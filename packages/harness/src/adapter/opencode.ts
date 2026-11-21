/**
 * OpenCode HTTP/SSE harness adapter.
 *
 * Controls OpenCode via its HTTP API (`opencode serve`).
 * OpenCode is an open-source coding agent (MIT license) that exposes a
 * full REST API with SSE event streaming when run in server mode.
 *
 * OpenCode server supports:
 * - `opencode serve` — headless HTTP server on port 4096 (default)
 * - `POST /api/session` — create a new session
 * - `POST /api/session/{id}/prompt` — send a message/prompt
 * - `GET /api/session/{id}/message` — retrieve messages
 * - `GET /api/event` — SSE event stream
 * - `GET /api/session/{id}` — get session status
 * - `DELETE /api/session/{id}` — close/terminate session
 * - Authentication via Basic Auth (username/password) or Bearer token
 *
 * This adapter uses the REST API for session lifecycle and SSE for real-time
 * event streaming.
 *
 * References:
 * - https://github.com/anomalyco/opencode
 * - https://open-code.ai/en/docs/server
 * - https://opencode.ai/docs/api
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
// OpenCode API Types
// ============================================================================

/** OpenCode session object. */
interface OpenCodeSession {
	id: string;
	title?: string;
	createdAt?: string;
	updatedAt?: string;
	status?: string;
}

/** OpenCode event from SSE stream. */
interface OpenCodeEvent {
	type: string;
	sessionId?: string;
	data?: Record<string, unknown>;
	[key: string]: unknown;
}

// ============================================================================
// OpenCode Adapter
// ============================================================================

/** Configuration for the OpenCode adapter. */
export interface OpenCodeAdapterConfig {
	/** Base URL of the OpenCode server. Defaults to http://127.0.0.1:4096. */
	baseUrl?: string;
	/** API key or password for authentication. */
	apiKey?: string;
	/** Username for Basic Auth (optional). */
	username?: string;
	/** Request timeout in milliseconds. */
	timeoutMs?: number;
}

/**
 * Adapter for controlling OpenCode via its HTTP API and SSE events.
 */
export class OpenCodeAdapter implements HarnessDriver {
	public readonly id = "opencode";
	public readonly name = "OpenCode";

	private config: OpenCodeAdapterConfig;
	private sessions = new Map<string, HarnessSession>();
	private eventConsumers = new Map<
		string,
		{ resolve: (event: HarnessEvent) => void }[]
	>();
	private turnNumbers = new Map<string, number>();
	private sseConnections = new Map<string, EventSource>();

	constructor(config: OpenCodeAdapterConfig = {}) {
		this.config = {
			baseUrl: config.baseUrl || "http://127.0.0.1:4096",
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
			permissionHandling: false,
			usageReporting: true,
			modelSelection: true,
			workspaceIsolation: true,
			concurrentSessions: true,
			structuredOutput: false,
			protocol: "http_sse",
		};
	}

	async start(request: HarnessTaskRequest): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const sessionId = `opencode-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

		// Create a session via the API
		const sessionData = await this.apiRequest<OpenCodeSession>(
			"POST",
			"/api/session",
			{
				title: request.task.slice(0, 100),
				directory: request.workspacePath,
			},
		);

		const remoteSessionId = sessionData?.id || sessionId;

		this.turnNumbers.set(sessionId, 0);

		const session: HarnessSession = {
			id: sessionId,
			harnessId: this.id,
			state: "created",
			createdAt: now,
			updatedAt: now,
			remoteId: remoteSessionId,
			ompTaskId: request.ompTaskId,
			workspacePath: request.workspacePath,
			gitRevision: request.gitRevision,
			resumeData: { sessionId: remoteSessionId },
		};

		this.sessions.set(sessionId, session);

		// Start SSE event stream
		this.startSse(sessionId);

		// Send the initial task as a prompt
		await this.sendPrompt(remoteSessionId, request.task, request.model);

		session.state = "running";
		session.updatedAt = new Date().toISOString();

		return session;
	}

	async send(session: HarnessSession, input: HarnessInput): Promise<void> {
		const remoteSessionId = session.remoteId;
		if (!remoteSessionId) {
			throw new Error(`No remote session ID for ${session.id}`);
		}

		await this.sendPrompt(remoteSessionId, input.content);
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
		const remoteSessionId = session.remoteId;
		const turnNumber = this.turnNumbers.get(session.id) || 0;

		let state = session.state;
		if (remoteSessionId) {
			try {
				const data = await this.apiRequest<Record<string, unknown>>(
					"GET",
					`/api/session/${remoteSessionId}`,
				);
				if (data?.status) {
					const ocStatus = data.status as string;
					if (ocStatus === "busy" || ocStatus === "running") {
						state = "running";
					} else if (ocStatus === "idle" || ocStatus === "completed") {
						state = "idle";
					} else if (ocStatus === "closed" || ocStatus === "cancelled") {
						state = "cancelled";
					}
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
		const remoteSessionId = session.remoteId;
		if (remoteSessionId) {
			try {
				// Close the session to cancel
				await this.apiRequest("DELETE", `/api/session/${remoteSessionId}`);
			} catch {
				// Ignore cancellation errors
			}
		}

		session.state = "cancelled";
		session.updatedAt = new Date().toISOString();

		// Close SSE connection
		const sse = this.sseConnections.get(session.id);
		if (sse) {
			sse.close();
			this.sseConnections.delete(session.id);
		}
	}

	async resume(session: HarnessSession): Promise<HarnessSession> {
		const resumeData = session.resumeData as
			| { sessionId?: string }
			| undefined;
		if (!resumeData?.sessionId) {
			throw new Error("No session ID for resumption");
		}

		const now = new Date().toISOString();
		const newSessionId = `opencode-resumed-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

		this.turnNumbers.set(newSessionId, 0);

		const resumed: HarnessSession = {
			...session,
			id: newSessionId,
			state: "resuming",
			updatedAt: now,
		};

		this.sessions.set(newSessionId, resumed);
		this.startSse(newSessionId, resumeData.sessionId);

		resumed.state = "running";
		resumed.updatedAt = new Date().toISOString();

		return resumed;
	}

	async approve(
		_session: HarnessSession,
		_decision: ApprovalDecision,
	): Promise<void> {
		// OpenCode handles permissions internally; no approval forwarding
		console.warn(
			`Harness "${this.id}" does not support runtime approval forwarding`,
		);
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
		this.eventConsumers.clear();
		this.turnNumbers.clear();
	}

	// ============================================================================
	// Internal Methods
	// ============================================================================

	private async sendPrompt(
		remoteSessionId: string,
		content: string,
		model?: string,
	): Promise<void> {
		const body: Record<string, unknown> = {
			parts: [{ type: "text", text: content }],
		};

		if (model) {
			body.model = { modelID: model };
		}

		await this.apiRequest(
			"POST",
			`/api/session/${remoteSessionId}/prompt`,
			body,
		);
	}

	private async apiRequest<T>(
		method: string,
		path: string,
		body?: Record<string, unknown>,
	): Promise<T | undefined> {
		const url = `${this.config.baseUrl}${path}`;
		const headers: Record<string, string> = {
			"Content-Type": "application/json",
		};

		// Authentication
		if (this.config.apiKey) {
			headers["Authorization"] = `Bearer ${this.config.apiKey}`;
		} else if (this.config.username) {
			const credentials = btoa(
				`${this.config.username}:${this.config.apiKey || ""}`,
			);
			headers["Authorization"] = `Basic ${credentials}`;
		}

		const response = await fetch(url, {
			method,
			headers,
			body: body ? JSON.stringify(body) : undefined,
		});

		if (!response.ok) {
			throw new Error(
				`OpenCode API error: ${response.status} ${response.statusText}`,
			);
		}

		// 204 No Content
		if (response.status === 204) {
			return undefined as T;
		}

		return (await response.json()) as T;
	}

	private startSse(sessionId: string, remoteSessionId?: string): void {
		const sseUrl = `${this.config.baseUrl}/api/event`;

		const sse = new EventSource(sseUrl);

		sse.onmessage = (event) => {
			try {
				const data = JSON.parse(event.data) as OpenCodeEvent;

				// Filter events for this session
				if (remoteSessionId && data.sessionId !== remoteSessionId) {
					return;
				}
				if (!remoteSessionId && data.sessionId) {
					// Without a filter, deliver all events but tag with our session
				}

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
			const consumers = this.eventConsumers.get(sessionId) || [];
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
		event: OpenCodeEvent,
	): HarnessEvent | null {
		const type = event.type || "";
		const turnNumber = this.turnNumbers.get(sessionId) || 0;
		const base = {
			timestamp: new Date().toISOString(),
			sessionId,
			original: event,
		};

		// OpenCode event types from SSE bus
		switch (type) {
			case "session.prompt":
			case "session.started":
				this.turnNumbers.set(sessionId, turnNumber + 1);
				return {
					...base,
					type: "turn_started",
					turnId:
						(event.turnId as string) ||
						(event.id as string) ||
						`turn-${turnNumber + 1}`,
					turnNumber: turnNumber + 1,
				} as any;

			case "message.text":
			case "message.delta":
				return {
					...base,
					type: "message",
					turnId:
						(event.turnId as string) || `turn-${turnNumber}`,
					text:
						(event.text as string) ||
						(event.delta as string) ||
						(event.content as string) ||
						"",
					isFinal: false,
				} as any;

			case "message.completed":
				return {
					...base,
					type: "message",
					turnId:
						(event.turnId as string) || `turn-${turnNumber}`,
					text: "",
					isFinal: true,
				} as any;

			case "tool.call":
			case "tool.start":
				return {
					...base,
					type: "tool_requested",
					toolExecutionId:
						(event.toolCallId as string) ||
						(event.id as string) ||
						`tool-${Date.now()}`,
					turnId:
						(event.turnId as string) || `turn-${turnNumber}`,
					toolName: (event.name as string) || "",
					parameters:
						(event.input as Record<string, unknown>) ||
						(event.params as Record<string, unknown>) ||
						{},
				} as any;

			case "tool.result":
			case "tool.completed":
				return {
					...base,
					type: "tool_completed",
					toolExecutionId:
						(event.toolCallId as string) ||
						(event.id as string) ||
						"",
					turnId:
						(event.turnId as string) || `turn-${turnNumber}`,
					toolName: (event.name as string) || "",
					success: (event.status as string) !== "error",
					durationMs: (event.duration as number) || 0,
				} as any;

			case "file.write":
			case "file.modified":
				return {
					...base,
					type: "file_modified",
					filePath:
						(event.path as string) ||
						(event.file as string) ||
						"",
					operation: "write" as const,
				} as any;

			case "process.start":
				return {
					...base,
					type: "process_started",
					command: (event.command as string) || "",
					processId: (event.pid as number) || 0,
				} as any;

			case "process.complete":
			case "process.end":
				return {
					...base,
					type: "process_completed",
					command: (event.command as string) || "",
					exitCode: (event.exitCode as number) || 0,
					durationMs: (event.duration as number) || 0,
				} as any;

			case "usage":
				return {
					...base,
					type: "usage",
					usage: {
						inputTokens:
							(event.inputTokens as number) ||
							(event.promptTokens as number) ||
							0,
						outputTokens:
							(event.outputTokens as number) ||
							(event.completionTokens as number) ||
							0,
						requests: 1,
						durationMs: (event.duration as number) || 0,
					},
				} as any;

			case "session.completed":
			case "turn.completed":
				return {
					...base,
					type: "turn_completed",
					turnId:
						(event.turnId as string) || `turn-${turnNumber}`,
					turnNumber,
					durationMs: (event.duration as number) || 0,
				} as any;

			case "session.error":
			case "turn.error":
				return {
					...base,
					type: "turn_failed",
					turnId:
						(event.turnId as string) || `turn-${turnNumber}`,
					turnNumber,
					error: (event.error as string) || "Unknown error",
				} as any;

			case "session.closed":
			case "session.cancelled":
				return {
					...base,
					type: "session_cancelled",
					reason: (event.reason as string) || "Cancelled",
				} as any;

			default:
				// Unknown event type — ignore
				return null;
		}
	}
}

/** Factory function. */
export function createOpenCodeAdapter(
	config?: OpenCodeAdapterConfig,
): HarnessDriver {
	return new OpenCodeAdapter(config);
}
