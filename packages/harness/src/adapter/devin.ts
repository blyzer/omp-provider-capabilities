/**
 * Devin AI harness adapter.
 *
 * Controls Devin via ACP (Agent Client Protocol) over stdio, with REST API v3
 * as a fallback for cloud-only scenarios. Devin is a cloud-based autonomous
 * AI software engineer by Cognition (proprietary).
 *
 * **Primary mode — ACP over stdio:**
 * Devin CLI supports `devin acp --cloud` which runs as an ACP server over
 * JSON-RPC 2.0 stdio. The REPL talks to `devin acp --cloud`, which relays
 * ACP to the Devin cloud ACP WebSocket. Requires a Devin account (sign in
 * with `devin auth login`).
 *
 * **Fallback mode — REST API v3:**
 * When the Devin CLI is not available, fall back to the REST API v3 for
 * session lifecycle management. Requires `DEVIN_API_KEY` (cog_ prefix)
 * and `DEVIN_ORG_ID`.
 *
 * ACP mode provides:
 * - Real-time bidirectional communication via stdio JSON-RPC
 * - Session lifecycle: initialize, new_session, send_prompt, etc.
 * - Structured events with tool calls and results
 * - Live steering and mid-turn interaction
 *
 * REST API mode provides:
 * - Session lifecycle: create, list, get, terminate, archive
 * - Message sending and listing
 * - Organization-scoped operations
 * - Polling-based event delivery (less real-time than ACP)
 *
 * References:
 * - https://docs.devin.ai/api-reference/overview
 * - https://docs.devin.ai/api-reference/v3/sessions/
 * - `devin --help | grep acp` — ACP support confirmation
 */

import { spawn, type ChildProcess } from "node:child_process";
import { createInterface, type Interface as ReadLineInterface } from "node:readline";
import type { HarnessDriver } from "../driver";
import type {
	HarnessCapabilities,
	HarnessSession,
	HarnessTaskRequest,
	HarnessInput,
	HarnessEvent,
	HarnessStatus,
	ApprovalDecision,
} from "../types";

// ============================================================================
// Devin ACP JSON-RPC Types
// ============================================================================

/** JSON-RPC 2.0 request from/to Devin ACP server. */
interface JsonRpcRequest {
	jsonrpc: "2.0";
	id: number | string;
	method: string;
	params?: Record<string, unknown>;
}

/** JSON-RPC 2.0 response from Devin ACP server. */
interface JsonRpcResponse {
	jsonrpc: "2.0";
	id: number | string;
	result?: Record<string, unknown>;
	error?: { code: number; message: string };
}

/** JSON-RPC 2.0 notification from Devin ACP server. */
interface JsonRpcNotification {
	jsonrpc: "2.0";
	method: string;
	params?: Record<string, unknown>;
}

/** Any JSON-RPC message. */
type JsonRpcMessage =
	| JsonRpcRequest
	| JsonRpcResponse
	| JsonRpcNotification;

// ============================================================================
// Devin REST API v3 Types (fallback mode)
// ============================================================================

/** Devin session from the REST API. */
interface DevinSession {
	id: string;
	status: string;
	createdAt: string;
	updatedAt: string;
	prompt?: string;
}

/** Devin message from the REST API. */
interface DevinMessage {
	id: string;
	type: "user" | "assistant" | "system";
	content: string;
	createdAt: string;
}

// ============================================================================
// Devin Adapter
// ============================================================================

/** Configuration for the Devin adapter. */
export interface DevinAdapterConfig {
	/** Mode: "acp" (primary, stdio JSON-RPC) or "rest" (fallback, HTTP API). */
	mode?: "acp" | "rest";
	/** Path to the devin executable. Defaults to "devin". */
	executable?: string;
	/** API key (cog_ prefix) for REST mode. Defaults to DEVIN_API_KEY env var. */
	apiKey?: string;
	/** Organization ID for REST mode. Defaults to DEVIN_ORG_ID env var. */
	orgId?: string;
	/** API base URL for REST mode. Defaults to https://api.cognition.ai. */
	baseUrl?: string;
}

/**
 * Adapter for controlling Devin via ACP (primary) or REST API (fallback).
 *
 * ACP mode uses `devin acp --cloud` subprocess with JSON-RPC 2.0 over stdio.
 * REST mode uses the Devin API v3 with polling-based event delivery.
 */
export class DevinAdapter implements HarnessDriver {
	public readonly id = "devin";
	public readonly name = "Devin AI";

	private config: DevinAdapterConfig;
	private mode: "acp" | "rest";

	// ACP mode state
	private processes = new Map<string, ChildProcess>();
	private readlines = new Map<string, ReadLineInterface>();
	private stdinWriters = new Map<string, NodeJS.WritableStream>();
	private rpcIdCounters = new Map<string, number>();

	// REST mode state
	private pollIntervals = new Map<string, ReturnType<typeof setInterval>>();

	// Shared state
	private sessions = new Map<string, HarnessSession>();
	private eventConsumers = new Map<
		string,
		Set<{ resolve: (event: HarnessEvent) => void }>
	>();
	private turnNumbers = new Map<string, number>();
	private pendingResponses = new Map<
		string,
		Map<number, { resolve: (data: unknown) => void; reject: (err: Error) => void }>
	>();

	constructor(config: DevinAdapterConfig = {}) {
		this.config = {
			mode: "acp",
			executable: "devin",
			apiKey: globalThis.process.env.DEVIN_API_KEY,
			orgId: globalThis.process.env.DEVIN_ORG_ID,
			baseUrl: "https://api.cognition.ai",
			...config,
		};
		this.mode = this.config.mode || "acp";
	}

	capabilities(): HarnessCapabilities {
		if (this.mode === "acp") {
			return {
				persistentSessions: true,
				liveSteering: true,
				structuredEvents: true,
				cancellation: true,
				resumption: true,
				permissionHandling: false,
				usageReporting: true,
				modelSelection: false,
				workspaceIsolation: true,
				concurrentSessions: true,
				structuredOutput: false,
				protocol: "acp",
			};
		}
		return {
			persistentSessions: true,
			liveSteering: true,
			structuredEvents: true,
			cancellation: true,
			resumption: true,
			permissionHandling: false,
			usageReporting: true,
			modelSelection: false,
			workspaceIsolation: true,
			concurrentSessions: true,
			structuredOutput: false,
			protocol: "http_sse",
		};
	}

	async start(request: HarnessTaskRequest): Promise<HarnessSession> {
		if (this.mode === "acp") {
			return this.startAcp(request);
		}
		return this.startRest(request);
	}

	async send(session: HarnessSession, input: HarnessInput): Promise<void> {
		if (this.mode === "acp") {
			return this.sendAcp(session, input);
		}
		return this.sendRest(session, input);
	}

	async *events(session: HarnessSession): AsyncIterable<HarnessEvent> {
		if (!this.eventConsumers.has(session.id)) {
			this.eventConsumers.set(session.id, new Set());
		}
		const consumers = this.eventConsumers.get(session.id)!;

		for (;;) {
			const event = await new Promise<HarnessEvent>((resolve) => {
				const entry = { resolve };
				consumers.add(entry as any);
			});

			yield event;

			if (
				event.type === "session_cancelled" ||
				event.type === "session_terminated"
			) {
				break;
			}
		}
	}

	async status(session: HarnessSession): Promise<HarnessStatus> {
		const turnNumber = this.turnNumbers.get(session.id) || 0;
		return {
			state: session.state,
			turnActive: session.state === "running",
			turnNumber,
		};
	}

	async cancel(session: HarnessSession): Promise<void> {
		if (this.mode === "acp") {
			return this.cancelAcp(session);
		}
		return this.cancelRest(session);
	}

	async resume(session: HarnessSession): Promise<HarnessSession> {
		if (this.mode === "acp") {
			return this.resumeAcp(session);
		}
		return this.resumeRest(session);
	}

	async approve(
		_session: HarnessSession,
		_decision: ApprovalDecision,
	): Promise<void> {
		// Devin handles permissions internally; no approval forwarding
		console.warn(
			`Harness "${this.id}" does not support runtime approval forwarding`,
		);
	}

	async dispose(): Promise<void> {
		if (this.mode === "acp") {
			for (const [id, process] of this.processes) {
				process.kill("SIGTERM");
				const sess = this.sessions.get(id);
				if (sess && sess.state !== "terminated") {
					sess.state = "terminated" as const;
					sess.updatedAt = new Date().toISOString();
				}
			}
			this.processes.clear();
			this.readlines.clear();
			this.stdinWriters.clear();
		} else {
			for (const [id, interval] of this.pollIntervals) {
				clearInterval(interval);
				const sess = this.sessions.get(id);
				if (sess && sess.state !== "terminated") {
					sess.state = "terminated" as const;
					sess.updatedAt = new Date().toISOString();
				}
			}
			this.pollIntervals.clear();
		}
		this.sessions.clear();
		this.eventConsumers.clear();
		this.turnNumbers.clear();
		this.rpcIdCounters.clear();
		this.pendingResponses.clear();
	}

	// ============================================================================
	// ACP Mode — stdio JSON-RPC
	// ============================================================================

	private async startAcp(request: HarnessTaskRequest): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const sessionId = `devin-acp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

		const executable = this.config.executable || "devin";
		const childProcess = spawn(executable, ["acp", "--cloud"], {
			cwd: request.workspacePath || globalThis.process.cwd(),
			env: { ...globalThis.process.env, ...(request.env || {}) },
			stdio: ["pipe", "pipe", "pipe"],
		});

		const readline = createInterface({
			input: childProcess.stdout!,
			crlfDelay: Number.POSITIVE_INFINITY,
		});

		this.processes.set(sessionId, childProcess);
		this.readlines.set(sessionId, readline);
		this.stdinWriters.set(sessionId, childProcess.stdin!);
		this.rpcIdCounters.set(sessionId, 0);
		this.pendingResponses.set(sessionId, new Map());
		this.turnNumbers.set(sessionId, 0);

		const session: HarnessSession = {
			id: sessionId,
			harnessId: this.id,
			state: "running",
			createdAt: now,
			updatedAt: now,
			ompTaskId: request.ompTaskId,
			workspacePath: request.workspacePath,
			processId: childProcess.pid,
		};

		this.sessions.set(sessionId, session);

		// Start reading JSON-RPC messages
		this.startReadingAcp(sessionId, readline, childProcess);

		// Initialize the ACP connection
		const initResult = await this.rpcCall(sessionId, "initialize", {
			protocolVersion: "1.0",
			clientInfo: { name: "omp-provider-capabilities" },
		});

		// Store server info if available
		if (initResult && typeof initResult === "object") {
			const serverInfo = initResult as Record<string, unknown>;
			if (serverInfo.serverInfo && typeof serverInfo.serverInfo === "object") {
				session.remoteId =
					(serverInfo.serverInfo as Record<string, unknown>).name as string;
			}
		}

		// Create a new session in Devin
		const newSessionResult = await this.rpcCall(sessionId, "session/new", {
			workspace: request.workspacePath,
		});

		if (newSessionResult && typeof newSessionResult === "object") {
			const resultObj = newSessionResult as Record<string, unknown>;
			if (resultObj.id) {
				session.remoteId = resultObj.id as string;
			}
		}

		// Send the initial task as a prompt
		await this.rpcNotify(sessionId, "session/send_prompt", {
			prompt: request.task,
		});

		return session;
	}

	async sendAcp(session: HarnessSession, input: HarnessInput): Promise<void> {
		await this.rpcNotify(session.id, "session/send_prompt", {
			prompt: input.content,
		});
	}

	async cancelAcp(session: HarnessSession): Promise<void> {
		// Try to cancel via ACP first
		await this.rpcNotify(session.id, "session/cancel", {});

		// Also kill the process
		const process = this.processes.get(session.id);
		if (process) {
			process.kill("SIGINT");
		}

		session.state = "cancelled";
		session.updatedAt = new Date().toISOString();

		this.deliverEvent(session.id, {
			type: "session_cancelled",
			timestamp: new Date().toISOString(),
			sessionId: session.id,
			reason: "Cancelled by user",
		} as any);
	}

	async resumeAcp(session: HarnessSession): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const sessionId = `devin-acp-resumed-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

		const executable = this.config.executable || "devin";
		const childProcess = spawn(executable, ["acp", "--cloud"], {
			cwd: session.workspacePath || globalThis.process.cwd(),
			env: { ...globalThis.process.env },
			stdio: ["pipe", "pipe", "pipe"],
		});

		const readline = createInterface({
			input: childProcess.stdout!,
			crlfDelay: Number.POSITIVE_INFINITY,
		});

		this.processes.set(sessionId, childProcess);
		this.readlines.set(sessionId, readline);
		this.stdinWriters.set(sessionId, childProcess.stdin!);
		this.rpcIdCounters.set(sessionId, 0);
		this.pendingResponses.set(sessionId, new Map());
		this.turnNumbers.set(sessionId, this.turnNumbers.get(session.id) || 0);

		const resumedSession: HarnessSession = {
			...session,
			id: sessionId,
			state: "resuming",
			createdAt: now,
			updatedAt: now,
			processId: childProcess.pid,
		};

		this.sessions.set(sessionId, resumedSession);
		this.startReadingAcp(sessionId, readline, childProcess);

		// Re-initialize
		await this.rpcCall(sessionId, "initialize", {
			protocolVersion: "1.0",
			clientInfo: { name: "omp-provider-capabilities" },
		});

		// Resume existing session
		if (session.remoteId) {
			await this.rpcCall(sessionId, "session/resume", {
				id: session.remoteId,
			});
		}

		this.deliverEvent(sessionId, {
			type: "session_resumed",
			timestamp: now,
			sessionId,
			session: resumedSession,
		} as any);

		resumedSession.state = "running";
		return resumedSession;
	}

	// ============================================================================
	// ACP JSON-RPC Communication
	// ============================================================================

	private startReadingAcp(
		sessionId: string,
		readline: ReadLineInterface,
		process: ChildProcess,
	): void {
		readline.on("line", (line: string) => {
			try {
				const message = JSON.parse(line) as JsonRpcMessage;
				this.handleJsonRpcMessage(sessionId, message);
			} catch {
				// Ignore non-JSON lines
			}
		});

		process.on("exit", (code) => {
			this.processes.delete(sessionId);
			readline.close();
			this.stdinWriters.delete(sessionId);

			const session = this.sessions.get(sessionId);
			if (session) {
				session.state = code === 0 ? "completed" : "terminated";
				session.updatedAt = new Date().toISOString();

				this.deliverEvent(sessionId, {
					type: "session_terminated",
					timestamp: new Date().toISOString(),
					sessionId,
					exitCode: code,
				} as any);
			}
		});
	}

	private handleJsonRpcMessage(
		sessionId: string,
		message: JsonRpcMessage,
	): void {
		// Response to a pending request
		if ("id" in message && message.id !== undefined) {
			const pending = this.pendingResponses.get(sessionId);
			if (pending) {
				const waiter = pending.get(message.id as number);
				if (waiter) {
					pending.delete(message.id as number);
					if ("error" in message && (message as JsonRpcResponse).error) {
						const resp = message as JsonRpcResponse;
						waiter.reject(
							new Error(resp.error?.message || "RPC error"),
						);
					} else {
						const resp = message as JsonRpcResponse;
						waiter.resolve(resp.result || {});
					}
					return;
				}
			}
		}

		// Notification — normalize to harness event
		if (!("id" in message)) {
			const notification = message as JsonRpcNotification;
			const event = this.normalizeAcpNotification(sessionId, notification);
			if (event) {
				this.deliverEvent(sessionId, event);
			}
		}
	}

	private normalizeAcpNotification(
		sessionId: string,
		notification: JsonRpcNotification,
	): HarnessEvent | null {
		const turnNumber = this.turnNumbers.get(sessionId) || 0;
		const base = {
			timestamp: new Date().toISOString(),
			sessionId,
			original: notification,
		};
		const params = notification.params || {};

		switch (notification.method) {
			case "session/started":
			case "session/turn_started":
				this.turnNumbers.set(sessionId, turnNumber + 1);
				return {
					...base,
					type: "turn_started",
					turnId: `turn-${turnNumber + 1}`,
					turnNumber: turnNumber + 1,
				} as any;

			case "session/message":
			case "session/text":
				return {
					...base,
					type: "message",
					turnId: `turn-${turnNumber}`,
					text: (params.text as string) || (params.content as string) || "",
					isFinal: false,
				} as any;

			case "session/tool_call":
			case "session/tool_requested":
				return {
					...base,
					type: "tool_requested",
					toolExecutionId:
						(params.toolCallId as string) || `tool-${Date.now()}`,
					turnId: `turn-${turnNumber}`,
					toolName: (params.name as string) || "",
					parameters:
						(params.input as Record<string, unknown>) ||
						(params.arguments as Record<string, unknown>) ||
						{},
				} as any;

			case "session/tool_result":
			case "session/tool_completed":
				return {
					...base,
					type: "tool_completed",
					toolExecutionId: (params.toolCallId as string) || "",
					turnId: `turn-${turnNumber}`,
					toolName: (params.name as string) || "",
					success: !(params.error as boolean),
					durationMs: 0,
				} as any;

			case "session/turn_completed":
				return {
					...base,
					type: "turn_completed",
					turnId: `turn-${turnNumber}`,
					turnNumber,
					durationMs: 0,
				} as any;

			case "session/usage":
				return {
					...base,
					type: "usage",
					turnId: `turn-${turnNumber}`,
					inputTokens: (params.inputTokens as number) || 0,
					outputTokens: (params.outputTokens as number) || 0,
					costUsd: (params.cost as number) || 0,
				} as any;

			default:
				return null;
		}
	}

	private nextRpcId(sessionId: string): number {
		const counter = this.rpcIdCounters.get(sessionId) || 0;
		const next = counter + 1;
		this.rpcIdCounters.set(sessionId, next);
		return next;
	}

	private rpcCall(
		sessionId: string,
		method: string,
		params?: Record<string, unknown>,
	): Promise<unknown> {
		return new Promise((resolve, reject) => {
			const stdin = this.stdinWriters.get(sessionId);
			if (!stdin) {
				reject(new Error("No stdin writer for session"));
				return;
			}

			const id = this.nextRpcId(sessionId);
			const message: JsonRpcRequest = {
				jsonrpc: "2.0",
				id,
				method,
				params,
			};

			const pending = this.pendingResponses.get(sessionId);
			if (pending) {
				pending.set(id, { resolve, reject });
			}

			stdin.write(JSON.stringify(message) + "\n");
		});
	}

	private rpcNotify(
		sessionId: string,
		method: string,
		params?: Record<string, unknown>,
	): Promise<void> {
		const stdin = this.stdinWriters.get(sessionId);
		if (!stdin) {
			return Promise.reject(new Error("No stdin writer for session"));
		}

		const message: JsonRpcNotification = { jsonrpc: "2.0", method, params };
		stdin.write(JSON.stringify(message) + "\n");
		return Promise.resolve();
	}

	// ============================================================================
	// REST API Mode — Fallback
	// ============================================================================

	private async startRest(request: HarnessTaskRequest): Promise<HarnessSession> {
		const apiKey = this.config.apiKey;
		if (!apiKey) {
			throw new Error(
				'Devin API key is required for REST mode. Set DEVIN_API_KEY or pass apiKey in config.',
			);
		}

		const orgId = this.config.orgId;
		if (!orgId) {
			throw new Error(
				'Devin org ID is required for REST mode. Set DEVIN_ORG_ID or pass orgId in config.',
			);
		}

		const baseUrl = this.config.baseUrl || "https://api.cognition.ai";

		const sessionData = await this.apiPost<DevinSession>(
			`${baseUrl}/v3/organizations/${orgId}/sessions`,
			{
				prompt: request.task,
				repositories: request.workspacePath
					? [{ path: request.workspacePath }]
					: [],
			},
			apiKey,
		);

		const now = new Date().toISOString();
		const sessionId = `devin-rest-${sessionData.id}`;

		const session: HarnessSession = {
			id: sessionId,
			harnessId: this.id,
			state: "running",
			remoteId: sessionData.id,
			createdAt: now,
			updatedAt: now,
			ompTaskId: request.ompTaskId,
			workspacePath: request.workspacePath,
		};

		this.sessions.set(sessionId, session);
		this.turnNumbers.set(sessionId, 0);

		await this.apiPost(
			`${baseUrl}/v3/organizations/${orgId}/sessions/${sessionData.id}/messages`,
			{ content: request.task, type: "user" },
			apiKey,
		);

		this.startPolling(sessionId, orgId, sessionData.id, apiKey, baseUrl);

		return session;
	}

	async sendRest(session: HarnessSession, input: HarnessInput): Promise<void> {
		const apiKey = this.config.apiKey!;
		const orgId = this.config.orgId!;
		const baseUrl = this.config.baseUrl || "https://api.cognition.ai";

		if (!session.remoteId) {
			throw new Error("Session has no remote ID");
		}

		await this.apiPost(
			`${baseUrl}/v3/organizations/${orgId}/sessions/${session.remoteId}/messages`,
			{ content: input.content, type: "user" },
			apiKey,
		);
	}

	async cancelRest(session: HarnessSession): Promise<void> {
		const apiKey = this.config.apiKey;
		const orgId = this.config.orgId;
		const baseUrl = this.config.baseUrl || "https://api.cognition.ai";

		if (apiKey && orgId && session.remoteId) {
			try {
				await this.apiDelete(
					`${baseUrl}/v3/organizations/${orgId}/sessions/${session.remoteId}`,
					apiKey,
				);
			} catch {
				// Session may already be terminated
			}
		}

		const interval = this.pollIntervals.get(session.id);
		if (interval) {
			clearInterval(interval);
			this.pollIntervals.delete(session.id);
		}

		session.state = "cancelled";
		session.updatedAt = new Date().toISOString();

		this.deliverEvent(session.id, {
			type: "session_cancelled",
			timestamp: new Date().toISOString(),
			sessionId: session.id,
			reason: "Cancelled by user",
		} as any);
	}

	async resumeRest(session: HarnessSession): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const apiKey = this.config.apiKey!;
		const orgId = this.config.orgId!;
		const baseUrl = this.config.baseUrl || "https://api.cognition.ai";

		if (!session.remoteId) {
			throw new Error("Cannot resume session without remote ID");
		}

		const sessionId = `devin-rest-resumed-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

		const resumedSession: HarnessSession = {
			...session,
			id: sessionId,
			state: "resuming",
			createdAt: now,
			updatedAt: now,
		};

		this.sessions.set(sessionId, resumedSession);
		this.turnNumbers.set(sessionId, this.turnNumbers.get(session.id) || 0);

		this.startPolling(sessionId, orgId, session.remoteId, apiKey, baseUrl);

		this.deliverEvent(sessionId, {
			type: "session_resumed",
			timestamp: now,
			sessionId,
			session: resumedSession,
		} as any);

		resumedSession.state = "running";
		return resumedSession;
	}

	// ============================================================================
	// Shared Internal Methods
	// ============================================================================

	private startPolling(
		sessionId: string,
		orgId: string,
		remoteId: string,
		apiKey: string,
		baseUrl: string,
	): void {
		const interval = setInterval(async () => {
			try {
				const messages = await this.apiGet<DevinMessage[]>(
					`${baseUrl}/v3/organizations/${orgId}/sessions/${remoteId}/messages`,
					apiKey,
				);

				for (const msg of messages) {
					const event = this.normalizeRestMessage(sessionId, msg);
					if (event) {
						this.deliverEvent(sessionId, event);
					}
				}
			} catch {
				// Polling errors are expected when session is terminated
			}
		}, 2000);

		this.pollIntervals.set(sessionId, interval);
	}

	private normalizeRestMessage(
		sessionId: string,
		message: DevinMessage,
	): HarnessEvent | null {
		const turnNumber = this.turnNumbers.get(sessionId) || 0;
		const base = {
			timestamp: message.createdAt || new Date().toISOString(),
			sessionId,
			original: message,
		};

		switch (message.type) {
			case "assistant":
				this.turnNumbers.set(sessionId, turnNumber + 1);
				return {
					...base,
					type: "message",
					turnId: `turn-${turnNumber + 1}`,
					text: message.content,
					isFinal: true,
				} as any;

			case "user":
				return {
					...base,
					type: "turn_started",
					turnId: `turn-${turnNumber + 1}`,
					turnNumber: turnNumber + 1,
				} as any;

			case "system":
				return null;

			default:
				return null;
		}
	}

	private deliverEvent(sessionId: string, event: HarnessEvent): void {
		const consumers = this.eventConsumers.get(sessionId);
		if (!consumers || consumers.size === 0) return;

		const consumer = consumers.values().next().value;
		if (consumer) {
			consumer.resolve(event);
		}
	}

	// ============================================================================
	// REST HTTP Client
	// ============================================================================

	private async apiGet<T>(url: string, apiKey: string): Promise<T> {
		const response = await globalThis.fetch(url, {
			method: "GET",
			headers: {
				Authorization: `Bearer ${apiKey}`,
				"Content-Type": "application/json",
			},
		});

		if (!response.ok) {
			throw new Error(
				`Devin API error: ${response.status} ${response.statusText}`,
			);
		}

		return response.json();
	}

	private async apiPost<T>(
		url: string,
		body: Record<string, unknown>,
		apiKey: string,
	): Promise<T> {
		const response = await globalThis.fetch(url, {
			method: "POST",
			headers: {
				Authorization: `Bearer ${apiKey}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify(body),
		});

		if (!response.ok) {
			throw new Error(
				`Devin API error: ${response.status} ${response.statusText}`,
			);
		}

		return response.json();
	}

	private async apiDelete(url: string, apiKey: string): Promise<void> {
		const response = await globalThis.fetch(url, {
			method: "DELETE",
			headers: {
				Authorization: `Bearer ${apiKey}`,
				"Content-Type": "application/json",
			},
		});

		if (!response.ok) {
			throw new Error(
				`Devin API error: ${response.status} ${response.statusText}`,
			);
		}
	}
}

/** Factory function. */
export function createDevinAdapter(
	config?: DevinAdapterConfig,
): HarnessDriver {
	return new DevinAdapter(config);
}
