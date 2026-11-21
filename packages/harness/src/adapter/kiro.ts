/**
 * Kiro CLI harness adapter.
 *
 * Controls Kiro via the Agent Client Protocol (ACP) over JSON-RPC stdio.
 * Kiro is AWS's agentic coding harness (proprietary, AWS IP License).
 *
 * Kiro supports:
 * - `kiro-cli acp` — ACP server over JSON-RPC 2.0 on stdin/stdout
 * - Full ACP method coverage (core 3/3, session 11/11)
 * - IDE integration via JetBrains AI Assistant and Zed
 *
 * This adapter uses the ACP protocol, reusing the same JSON-RPC pattern
 * as the Devin ACP adapter.
 *
 * References:
 * - https://kiro.dev/docs/cli/acp
 * - https://kiro.dev/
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
// ACP JSON-RPC Types
// ============================================================================

interface AcpJsonRpcRequest {
	jsonrpc: "2.0";
	id: number | string;
	method: string;
	params?: Record<string, unknown>;
}

interface AcpJsonRpcResponse {
	jsonrpc: "2.0";
	id?: number | string;
	result?: Record<string, unknown>;
	error?: { code: number; message: string };
}

interface AcpJsonRpcNotification {
	jsonrpc: "2.0";
	method: string;
	params?: Record<string, unknown>;
}

// ============================================================================
// Kiro ACP Adapter
// ============================================================================

/** Configuration for the Kiro adapter. */
export interface KiroAdapterConfig {
	/** Path to the kiro-cli executable. Defaults to "kiro-cli". */
	executable?: string;
	/** Agent configuration name. */
	agent?: string;
}

/**
 * Adapter for controlling Kiro via ACP protocol.
 */
export class KiroAdapter implements HarnessDriver {
	public readonly id = "kiro";
	public readonly name = "Kiro CLI";

	private config: KiroAdapterConfig;
	private processes = new Map<string, ChildProcess>();
	private readlines = new Map<string, ReadLineInterface>();
	private sessions = new Map<string, HarnessSession>();
	private eventConsumers = new Map<
		string,
		Set<{ resolve: (event: HarnessEvent) => void }>
	>();
	private turnNumbers = new Map<string, number>();
	private requestIdCounter = 0;
	private pendingRequests = new Map<
		number,
		{ resolve: (value: AcpJsonRpcResponse) => void; reject: (e: Error) => void }
	>();

	constructor(config: KiroAdapterConfig = {}) {
		this.config = config;
	}

	capabilities(): HarnessCapabilities {
		return {
			persistentSessions: true,
			liveSteering: true,
			structuredEvents: true,
			cancellation: true,
			resumption: true,
			permissionHandling: true,
			usageReporting: false,
			modelSelection: true,
			workspaceIsolation: true,
			concurrentSessions: true,
			structuredOutput: false,
			protocol: "acp",
		};
	}

	async start(request: HarnessTaskRequest): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const sessionId = `kiro-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

		const executable = this.config.executable || "kiro-cli";
		const cliArgs: string[] = ["acp"];

		if (this.config.agent) {
			cliArgs.push("--agent", this.config.agent);
		}

		const childEnv = {
			...globalThis.process.env,
			...(request.env || {}),
		};

		const childProcess = spawn(executable, cliArgs, {
			cwd: request.workspacePath || globalThis.process.cwd(),
			env: childEnv,
			stdio: ["pipe", "pipe", "pipe"],
		});

		const readline = createInterface({
			input: childProcess.stdout!,
			crlfDelay: Number.POSITIVE_INFINITY,
		});

		this.processes.set(sessionId, childProcess);
		this.readlines.set(sessionId, readline);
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

		// Start reading ACP messages
		this.startReading(sessionId, readline, childProcess, childProcess.stdin!);

		// Initialize ACP session
		await this.sendAcpRequest(sessionId, "initialize", {
			protocolVersion: "1.0",
			capabilities: {},
		});

		// Start the task
		await this.sendAcpRequest(sessionId, "session/start", {
			task: request.task,
			model: request.model,
		});

		return session;
	}

	async send(session: HarnessSession, input: HarnessInput): Promise<void> {
		await this.sendAcpRequest(session.id, "session/send", {
			content: input.content,
		});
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
		try {
			await this.sendAcpRequest(session.id, "session/cancel", {});
		} catch {
			// Fallback to process kill
			const process = this.processes.get(session.id);
			if (process) {
				process.kill("SIGINT");
			}
		}

		session.state = "cancelled";
		session.updatedAt = new Date().toISOString();
	}

	async resume(session: HarnessSession): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const sessionId = `kiro-resumed-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

		const executable = this.config.executable || "kiro-cli";
		const cliArgs: string[] = ["acp"];

		if (this.config.agent) {
			cliArgs.push("--agent", this.config.agent);
		}

		const childEnv = {
			...globalThis.process.env,
			...(session.resumeData as Record<string, string> || {}),
		};

		const childProcess = spawn(executable, cliArgs, {
			cwd: session.workspacePath || globalThis.process.cwd(),
			env: childEnv,
			stdio: ["pipe", "pipe", "pipe"],
		});

		const readline = createInterface({
			input: childProcess.stdout!,
			crlfDelay: Number.POSITIVE_INFINITY,
		});

		this.processes.set(sessionId, childProcess);
		this.readlines.set(sessionId, readline);
		this.turnNumbers.set(sessionId, 0);

		const resumedSession: HarnessSession = {
			...session,
			id: sessionId,
			state: "running",
			createdAt: now,
			updatedAt: now,
			processId: childProcess.pid,
		};

		this.sessions.set(sessionId, resumedSession);
		this.startReading(sessionId, readline, childProcess, childProcess.stdin!);

		await this.sendAcpRequest(sessionId, "initialize", {
			protocolVersion: "1.0",
			capabilities: {},
		});

		this.deliverEvent(sessionId, {
			type: "session_resumed",
			timestamp: now,
			sessionId,
			session: resumedSession,
		} as any);

		return resumedSession;
	}

	async approve(
		session: HarnessSession,
		decision: ApprovalDecision,
	): Promise<void> {
		await this.sendAcpRequest(session.id, "session/approve", {
			requestId: decision.requestId,
			approved: decision.approved,
		});
	}

	async dispose(): Promise<void> {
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
		this.sessions.clear();
		this.eventConsumers.clear();
		this.turnNumbers.clear();
		this.pendingRequests.clear();
	}

	// ============================================================================
	// Internal Methods
	// ============================================================================

	private startReading(
		sessionId: string,
		readline: ReadLineInterface,
		process: ChildProcess,
		stdin: NodeJS.WritableStream,
	): void {
		readline.on("line", (line: string) => {
			try {
				const message: AcpJsonRpcResponse | AcpJsonRpcNotification =
					JSON.parse(line);
				this.handleAcpMessage(sessionId, message);
			} catch {
				// Ignore non-JSON lines
			}
		});

		process.on("exit", (code) => {
			this.processes.delete(sessionId);
			readline.close();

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

	private handleAcpMessage(
		sessionId: string,
		message: AcpJsonRpcResponse | AcpJsonRpcNotification,
	): void {
		// Check if it's a response to a pending request
		if ("id" in message && message.id !== undefined) {
			const pending = this.pendingRequests.get(message.id as number);
			if (pending) {
				this.pendingRequests.delete(message.id as number);
				if (message.error) {
					pending.reject(new Error(message.error.message));
				} else {
					pending.resolve(message as AcpJsonRpcResponse);
				}
				return;
			}
		}

		// It's a notification — normalize and deliver
		const notification = message as AcpJsonRpcNotification;
		const event = this.normalizeNotification(sessionId, notification);
		if (event) {
			this.deliverEvent(sessionId, event);
		}
	}

	private async sendAcpRequest(
		sessionId: string,
		method: string,
		params?: Record<string, unknown>,
	): Promise<AcpJsonRpcResponse> {
		const process = this.processes.get(sessionId);
		if (!process || !process.stdin) {
			throw new Error(`No process found for session ${sessionId}`);
		}

		const id = ++this.requestIdCounter;
		const request: AcpJsonRpcRequest = {
			jsonrpc: "2.0",
			id,
			method,
			params,
		};

		process.stdin.write(JSON.stringify(request) + "\n");

		return new Promise((resolve, reject) => {
			this.pendingRequests.set(id, { resolve, reject });
		});
	}

	private deliverEvent(sessionId: string, event: HarnessEvent): void {
		const consumers = this.eventConsumers.get(sessionId);
		if (!consumers || consumers.size === 0) return;

		const consumer = consumers.values().next().value;
		if (consumer) {
			consumer.resolve(event);
		}
	}

	private normalizeNotification(
		sessionId: string,
		notification: AcpJsonRpcNotification,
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
				this.turnNumbers.set(sessionId, turnNumber + 1);
				return {
					...base,
					type: "turn_started",
					turnId: `turn-${turnNumber + 1}`,
					turnNumber: turnNumber + 1,
				} as any;

			case "session/message":
				return {
					...base,
					type: "message",
					turnId: `turn-${turnNumber}`,
					text: (params.text as string) || "",
					isFinal: false,
				} as any;

			case "session/tool_requested":
				return {
					...base,
					type: "tool_requested",
					toolExecutionId:
						(params.toolCallId as string) || `tool-${Date.now()}`,
					turnId: `turn-${turnNumber}`,
					toolName: (params.toolName as string) || "",
					parameters:
						(params.parameters as Record<string, unknown>) || {},
				} as any;

			case "session/tool_completed":
				return {
					...base,
					type: "tool_completed",
					toolExecutionId: (params.toolCallId as string) || "",
					turnId: `turn-${turnNumber}`,
					toolName: "",
					success: true,
					durationMs: 0,
				} as any;

			case "session/permission_requested":
				return {
					...base,
					type: "permission_requested",
					toolExecutionId:
						(params.toolCallId as string) || `tool-${Date.now()}`,
					turnId: `turn-${turnNumber}`,
					toolName: (params.toolName as string) || "",
					action: (params.action as string) || "",
				} as any;

			case "session/completed":
				return {
					...base,
					type: "turn_completed",
					turnId: `turn-${turnNumber}`,
					turnNumber,
					durationMs: 0,
				} as any;

			case "session/failed":
				return {
					...base,
					type: "turn_failed",
					turnId: `turn-${turnNumber}`,
					turnNumber,
					error: (params.error as string) || "Unknown error",
				} as any;

			default:
				return null;
		}
	}
}

/** Factory function. */
export function createKiroAdapter(config?: KiroAdapterConfig): HarnessDriver {
	return new KiroAdapter(config);
}
