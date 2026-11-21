/**
 * OpenAI Codex App Server harness adapter.
 *
 * Controls OpenAI Codex via its App Server JSON-RPC HTTP API.
 * Supports persistent sessions, streaming events via SSE, and structured control.
 *
 * The Codex App Server exposes:
 * - JSON-RPC over HTTP for commands
 * - SSE for event streaming
 * - Thread creation and resumption
 * - Approval requests
 * - Model selection
 */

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
// Codex App Server Types
// ============================================================================

/** JSON-RPC request. */
interface JsonRpcRequest {
	jsonrpc: "2.0";
	id: string;
	method: string;
	params?: Record<string, unknown>;
}

/** JSON-RPC response. */
interface JsonRpcResponse {
	jsonrpc: "2.0";
	id?: string;
	result?: unknown;
	error?: { code: number; message: string };
}

// ============================================================================
// Codex App Server Adapter
// ============================================================================

/** Configuration for the Codex App Server adapter. */
export interface CodexAppServerConfig {
	/** Base URL of the Codex App Server. Defaults to http://localhost:3000. */
	baseUrl?: string;
	/** API key for authentication. */
	apiKey?: string;
	/** Request timeout in milliseconds. */
	timeoutMs?: number;
}

/**
 * Adapter for controlling OpenAI Codex via its App Server.
 */
export class CodexAppServerAdapter implements HarnessDriver {
	public readonly id = "codex-app-server";
	public readonly name = "OpenAI Codex App Server";

	private config: CodexAppServerConfig;
	private sessions = new Map<string, HarnessSession>();
	private threads = new Map<string, string>(); // sessionId -> threadId
	private eventConsumers = new Map<
		string,
		{ resolve: (event: HarnessEvent) => void }[]
	>();
	private requestIds = new Map<string, number>();
	private turnNumbers = new Map<string, number>();
	private sseConnections = new Map<string, EventSource>();

	constructor(config: CodexAppServerConfig = {}) {
		this.config = {
			baseUrl: config.baseUrl || "http://localhost:3000",
			timeoutMs: config.timeoutMs || 300000,
			...config,
		};
	}

	capabilities(): HarnessCapabilities {
		return {
			persistentSessions: true,
			liveSteering: true,
			structuredEvents: true,
			cancellation: true,
			resumption: true,
			permissionHandling: true,
			usageReporting: true,
			modelSelection: true,
			workspaceIsolation: false,
			concurrentSessions: true,
			structuredOutput: false,
			protocol: "json_rpc_http",
		};
	}

	async start(request: HarnessTaskRequest): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const sessionId = `codex-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

		// Create a thread
		const threadId = await this.jsonRpc("createThread", {
			model: request.model,
			workspace: request.workspacePath,
		});

		this.threads.set(sessionId, threadId as string);
		this.requestIds.set(sessionId, 0);
		this.turnNumbers.set(sessionId, 0);

		const session: HarnessSession = {
			id: sessionId,
			harnessId: this.id,
			state: "created",
			createdAt: now,
			updatedAt: now,
			remoteId: threadId as string,
			ompTaskId: request.ompTaskId,
			workspacePath: request.workspacePath,
			gitRevision: request.gitRevision,
			resumeData: { threadId: threadId as string },
		};

		this.sessions.set(sessionId, session);

		// Start SSE event stream
		this.startSse(sessionId);

		// Send the initial task as a turn
		await this.jsonRpc("createTurn", {
			thread: threadId,
			message: request.task,
		});

		session.state = "running";
		session.updatedAt = new Date().toISOString();

		return session;
	}

	async send(session: HarnessSession, input: HarnessInput): Promise<void> {
		const threadId = this.threads.get(session.id);
		if (!threadId) {
			throw new Error(`No thread found for session ${session.id}`);
		}

		await this.jsonRpc("createTurn", {
			thread: threadId,
			message: input.content,
		});
	}

	async *events(session: HarnessSession): AsyncIterable<HarnessEvent> {
		for (;;) {
			const event = await this.waitForEvent(session.id);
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
		const threadId = this.threads.get(session.id);
		const turnNumber = this.turnNumbers.get(session.id) || 0;

		let state = session.state;
		if (threadId) {
			try {
				const result = await this.jsonRpc("getThread", {
					thread: threadId,
				});
				const thread = result as Record<string, unknown> | undefined;
				if (thread?.status) {
					// Map Codex status to our states
					const codexStatus = thread.status as string;
					if (codexStatus === "running") state = "running";
					else if (codexStatus === "completed") state = "idle";
					else if (codexStatus === "cancelled") state = "cancelled";
				}
			} catch {
				// Ignore status check errors
			}
		}

		return {
			state,
			turnActive: state === "running",
			turnNumber,
		};
	}

	async cancel(session: HarnessSession): Promise<void> {
		const threadId = this.threads.get(session.id);
		if (threadId) {
			await this.jsonRpc("cancelTurn", { thread: threadId });
		}

		session.state = "cancelled";
		session.updatedAt = new Date().toISOString();
	}

	async resume(session: HarnessSession): Promise<HarnessSession> {
		const resumeData = session.resumeData as
			| { threadId?: string }
			| undefined;
		if (!resumeData?.threadId) {
			throw new Error("No thread ID for resumption");
		}

		const now = new Date().toISOString();
		const newSessionId = `codex-resumed-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

		this.threads.set(newSessionId, resumeData.threadId);
		this.requestIds.set(newSessionId, 0);
		this.turnNumbers.set(newSessionId, 0);

		const resumed: HarnessSession = {
			...session,
			id: newSessionId,
			state: "resuming",
			updatedAt: now,
		};

		this.sessions.set(newSessionId, resumed);
		this.startSse(newSessionId);

		resumed.state = "running";
		resumed.updatedAt = new Date().toISOString();

		return resumed;
	}

	async approve(
		session: HarnessSession,
		decision: ApprovalDecision,
	): Promise<void> {
		const threadId = this.threads.get(session.id);
		if (!threadId) {
			throw new Error(`No thread found for session ${session.id}`);
		}

		await this.jsonRpc("respondToApproval", {
			thread: threadId,
			approvalId: decision.requestId,
			approved: decision.approved,
			reason: decision.reason,
		});
	}

	async dispose(): Promise<void> {
		for (const [id, sse] of this.sseConnections) {
			sse.close();
			const session = this.sessions.get(id);
			if (session && session.state !== "terminated") {
				session.state = "terminated";
				session.updatedAt = new Date().toISOString();
			}
		}
		this.sseConnections.clear();
		this.sessions.clear();
		this.threads.clear();
		this.eventConsumers.clear();
		this.requestIds.clear();
		this.turnNumbers.clear();
	}

	// ============================================================================
	// Internal Methods
	// ============================================================================

	private async jsonRpc(
		method: string,
		params?: Record<string, unknown>,
	): Promise<unknown> {
		const id = `codex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
		const request: JsonRpcRequest = {
			jsonrpc: "2.0",
			id,
			method,
			params,
		};

		const response = await fetch(`${this.config.baseUrl}/rpc`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				...(this.config.apiKey
					? { Authorization: `Bearer ${this.config.apiKey}` }
					: {}),
			},
			body: JSON.stringify(request),
		});

		if (!response.ok) {
			throw new Error(
				`Codex App Server HTTP error: ${response.status} ${response.statusText}`,
			);
		}

		const json = (await response.json()) as JsonRpcResponse;
		if (json.error) {
			throw new Error(
				`Codex App Server error: ${json.error.message} (code ${json.error.code})`,
			);
		}

		return json.result;
	}

	private startSse(sessionId: string): void {
		const threadId = this.threads.get(sessionId);
		if (!threadId) return;

		const sse = new EventSource(
			`${this.config.baseUrl}/events?thread=${threadId}`,
		);

		sse.onmessage = (event) => {
			try {
				const data = JSON.parse(event.data);
				const harnessEvent = this.normalizeEvent(sessionId, data);
				if (harnessEvent) {
					this.deliverEvent(sessionId, harnessEvent);
				}
			} catch {
				// Ignore parse errors
			}
		};

		sse.onerror = () => {
			sse.close();
			const session = this.sessions.get(sessionId);
			if (session) {
				session.state = "terminated";
				session.updatedAt = new Date().toISOString();
			}
		};

		this.sseConnections.set(sessionId, sse);
	}

	private waitForEvent(sessionId: string): Promise<HarnessEvent> {
		return new Promise((resolve) => {
			const consumers =
				this.eventConsumers.get(sessionId) || [];
			consumers.push({ resolve });
			this.eventConsumers.set(sessionId, consumers);
		});
	}

	private deliverEvent(sessionId: string, event: HarnessEvent): void {
		const consumers = this.eventConsumers.get(sessionId);
		if (!consumers || consumers.length === 0) return;

		const consumer = consumers.shift();
		if (consumer) {
			consumer.resolve(event);
		}
	}

	private normalizeEvent(
		sessionId: string,
		data: Record<string, unknown>,
	): HarnessEvent | null {
		const type = data.type as string;
		const turnNumber = this.turnNumbers.get(sessionId) || 0;
		const base = {
			timestamp: new Date().toISOString(),
			sessionId,
			original: data,
		};

		switch (type) {
			case "turn.started":
				this.turnNumbers.set(sessionId, turnNumber + 1);
				return {
					...base,
					type: "turn_started",
					turnId: (data.turn_id as string) || `turn-${turnNumber + 1}`,
					turnNumber: turnNumber + 1,
				} as any;

			case "message.delta":
				return {
					...base,
					type: "message",
					turnId: (data.turn_id as string) || `turn-${turnNumber}`,
					text: (data.delta as string) || "",
					isFinal: false,
				} as any;

			case "message.completed":
				return {
					...base,
					type: "message",
					turnId: (data.turn_id as string) || `turn-${turnNumber}`,
					text: "",
					isFinal: true,
				} as any;

			case "tool.use":
				return {
					...base,
					type: "tool_requested",
					toolExecutionId:
						(data.tool_call_id as string) || `tool-${Date.now()}`,
					turnId: (data.turn_id as string) || `turn-${turnNumber}`,
					toolName: (data.name as string) || "",
					parameters:
						(data.input as Record<string, unknown>) || {},
				} as any;

			case "tool.result":
				return {
					...base,
					type: "tool_completed",
					toolExecutionId:
						(data.tool_call_id as string) || "",
					turnId: (data.turn_id as string) || `turn-${turnNumber}`,
					toolName: "",
					success: !(data.error as boolean),
					durationMs: (data.duration_ms as number) || 0,
				} as any;

			case "approval.requested":
				return {
					...base,
					type: "permission_requested",
					approval: {
						id: (data.approval_id as string) || "",
						type: "tool_execution",
						description: (data.description as string) || "",
						name: (data.tool_name as string) || "",
					},
				} as any;

			case "usage":
				return {
					...base,
					type: "usage",
					usage: {
						inputTokens: (data.input_tokens as number) || 0,
						outputTokens: (data.output_tokens as number) || 0,
						requests: 1,
						durationMs: (data.duration_ms as number) || 0,
 					costUsd: data.cost_usd as number | undefined,
					},
				} as any;

			case "turn.completed":
				return {
					...base,
					type: "turn_completed",
					turnId: (data.turn_id as string) || `turn-${turnNumber}`,
					turnNumber,
					durationMs: (data.duration_ms as number) || 0,
				} as any;

			case "turn.failed":
				return {
					...base,
					type: "turn_failed",
					turnId: (data.turn_id as string) || `turn-${turnNumber}`,
					turnNumber,
					error: (data.error as string) || "Unknown error",
				} as any;

			case "turn.cancelled":
				return {
					...base,
					type: "session_cancelled",
				} as any;

			default:
				return null;
		}
	}
}

/** Factory function. */
export function createCodexAppServerAdapter(
	config?: CodexAppServerConfig,
): HarnessDriver {
	return new CodexAppServerAdapter(config);
}
