/**
 * Hermes Agent REST API harness adapter.
 *
 * Controls Hermes Agent via its REST API with session management and streaming.
 * Hermes Agent is an open-source autonomous AI agent by Nous Research (MIT license).
 *
 * Hermes Agent supports:
 * - `POST /api/sessions/{id}/chat` — synchronous agent turn
 * - `POST /api/sessions/{id}/chat/stream` — SSE streaming variant
 * - Session management via REST API
 * - ACP server mode (`hermes acp`)
 * - OpenAI-compatible endpoints
 *
 * This adapter uses the REST API with SSE streaming.
 *
 * References:
 * - https://github.com/NousResearch/hermes-agent
 * - https://hermes-agent.nousresearch.com/docs/user-guide/features/api-server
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
// Hermes REST API Types
// ============================================================================

/** SSE event from Hermes Agent chat/stream endpoint. */
interface HermesSseEvent {
	event: string;
	data: string;
}

// ============================================================================
// Hermes Agent Adapter
// ============================================================================

/** Configuration for the Hermes Agent adapter. */
export interface HermesAgentAdapterConfig {
	/** Base URL of the Hermes API server. Defaults to "http://localhost:8080". */
	baseUrl?: string;
	/** API server key for authentication. Defaults to HERMES_API_SERVER_KEY env var. */
	apiKey?: string;
}

/**
 * Adapter for controlling Hermes Agent via its REST API.
 */
export class HermesAgentAdapter implements HarnessDriver {
	public readonly id = "hermes-agent";
	public readonly name = "Hermes Agent";

	private config: HermesAgentAdapterConfig;
	private sessions = new Map<string, HarnessSession>();
	private eventConsumers = new Map<
		string,
		Set<{ resolve: (event: HarnessEvent) => void }>
	>();
	private turnNumbers = new Map<string, number>();
	private abortControllers = new Map<string, AbortController>();

	constructor(config: HermesAgentAdapterConfig = {}) {
		this.config = {
			baseUrl: "http://localhost:8080",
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
			usageReporting: false,
			modelSelection: true,
			workspaceIsolation: false,
			concurrentSessions: true,
			structuredOutput: false,
			protocol: "http_sse",
		};
	}

	private getApiKey(): string {
		return (
			this.config.apiKey ||
			globalThis.process.env.HERMES_API_SERVER_KEY ||
			""
		);
	}

	private headers(): Record<string, string> {
		const apiKey = this.getApiKey();
		return {
			"Content-Type": "application/json",
			...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
		};
	}

	async start(request: HarnessTaskRequest): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const sessionId = `hermes-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

		const apiKey = this.getApiKey();
		if (!apiKey) {
			throw new Error(
				"Hermes API key is required. Set HERMES_API_SERVER_KEY or config.apiKey.",
			);
		}

		const baseUrl = this.config.baseUrl!.replace(/\/+$/, "");

		// Create a session by sending the first message
		const session: HarnessSession = {
			id: sessionId,
			harnessId: this.id,
			state: "running",
			createdAt: now,
			updatedAt: now,
			ompTaskId: request.ompTaskId,
			workspacePath: request.workspacePath,
		};

		this.sessions.set(sessionId, session);
		this.turnNumbers.set(sessionId, 0);

		// Start streaming the first turn
		this.startStreaming(sessionId, request.task, baseUrl, request.model);

		return session;
	}

	async send(session: HarnessSession, input: HarnessInput): Promise<void> {
		const baseUrl = this.config.baseUrl!.replace(/\/+$/, "");

		if (!session.remoteId) {
			throw new Error("No Hermes session ID available");
		}

		this.startStreaming(
			session.id,
			input.content || "",
			baseUrl,
			undefined,
			session.remoteId,
		);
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
		const controller = this.abortControllers.get(session.id);
		if (controller) {
			controller.abort();
			this.abortControllers.delete(session.id);
		}

		session.state = "cancelled";
		session.updatedAt = new Date().toISOString();
	}

	async resume(session: HarnessSession): Promise<HarnessSession> {
		const now = new Date().toISOString();

		if (!session.remoteId) {
			throw new Error("No Hermes session ID available for resumption");
		}

		const resumedSession: HarnessSession = {
			...session,
			state: "running",
			updatedAt: now,
		};

		this.sessions.set(session.id, resumedSession);
		this.deliverEvent(session.id, {
			type: "session_resumed",
			timestamp: now,
			sessionId: session.id,
			session: resumedSession,
		} as any);

		return resumedSession;
	}

	async approve(
		_session: HarnessSession,
		_decision: ApprovalDecision,
	): Promise<void> {
		console.warn(
			`Harness "${this.id}" does not support runtime approval forwarding`,
		);
	}

	async dispose(): Promise<void> {
		for (const [id, controller] of this.abortControllers) {
			controller.abort();
			const sess = this.sessions.get(id);
			if (sess && sess.state !== "terminated") {
				sess.state = "terminated" as const;
				sess.updatedAt = new Date().toISOString();
			}
		}
		this.abortControllers.clear();
		this.sessions.clear();
		this.eventConsumers.clear();
		this.turnNumbers.clear();
	}

	// ============================================================================
	// Internal Methods
	// ============================================================================

	private async startStreaming(
		sessionId: string,
		input: string,
		baseUrl: string,
		model?: string,
		remoteSessionId?: string,
	): Promise<void> {
		const controller = new AbortController();
		this.abortControllers.set(sessionId, controller);

		const session = this.sessions.get(sessionId);
		if (session) {
			session.state = "running";
		}

		this.turnNumbers.set(sessionId, (this.turnNumbers.get(sessionId) || 0) + 1);
		const turnNumber = this.turnNumbers.get(sessionId)!;

		this.deliverEvent(sessionId, {
			type: "turn_started",
			timestamp: new Date().toISOString(),
			sessionId,
			turnId: `turn-${turnNumber}`,
			turnNumber,
		} as any);

		const url = remoteSessionId
			? `${baseUrl}/api/sessions/${remoteSessionId}/chat/stream`
			: `${baseUrl}/api/chat/stream`;

		try {
			const response = await fetch(url, {
				method: "POST",
				headers: this.headers(),
				body: JSON.stringify({
					input,
					...(model ? { model } : {}),
				}),
				signal: controller.signal,
			});

			if (!response.body) {
				throw new Error("No response body from Hermes API");
			}

			const reader = response.body.getReader();
			const decoder = new TextDecoder();
			let buffer = "";

			while (true) {
				const { done, value } = await reader.read();
				if (done) break;

				buffer += decoder.decode(value, { stream: true });
				const lines = buffer.split("\n");
				buffer = lines.pop() || "";

				for (const line of lines) {
					if (line.startsWith("data: ")) {
						const data = line.slice(6);
						if (data === "[DONE]") {
							this.deliverEvent(sessionId, {
								type: "turn_completed",
								timestamp: new Date().toISOString(),
								sessionId,
								turnId: `turn-${turnNumber}`,
								turnNumber,
								durationMs: 0,
							} as any);
							continue;
						}

						try {
							const parsed = JSON.parse(data);
							const event = this.normalizeSseEvent(
								sessionId,
								turnNumber,
								parsed,
							);
							if (event) {
								this.deliverEvent(sessionId, event);
							}
						} catch {
							// Skip non-JSON data
						}
					}
				}
			}
		} catch (error: any) {
			if (error.name === "AbortError") {
				this.deliverEvent(sessionId, {
					type: "session_cancelled",
					timestamp: new Date().toISOString(),
					sessionId,
				} as any);
			} else {
				this.deliverEvent(sessionId, {
					type: "turn_failed",
					timestamp: new Date().toISOString(),
					sessionId,
					turnId: `turn-${turnNumber}`,
					turnNumber,
					error: error.message || "Unknown error",
				} as any);
			}
		} finally {
			this.abortControllers.delete(sessionId);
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

	private normalizeSseEvent(
		sessionId: string,
		turnNumber: number,
		data: Record<string, unknown>,
	): HarnessEvent | null {
		const base = {
			timestamp: new Date().toISOString(),
			sessionId,
			original: data,
		};

		// Hermes SSE events: assistant.delta, assistant.commentary,
		// tool.started, tool.completed, tool.failed, run.completed, etc.
		const event = data.event as string;

		if (event?.startsWith("assistant.")) {
			return {
				...base,
				type: "message",
				turnId: `turn-${turnNumber}`,
				text: (data.text as string) || "",
				isFinal: false,
			} as any;
		}

		if (event === "tool.started") {
			return {
				...base,
				type: "tool_requested",
				toolExecutionId:
					(data.toolId as string) || `tool-${Date.now()}`,
				turnId: `turn-${turnNumber}`,
				toolName: (data.toolName as string) || "",
				parameters:
					(data.parameters as Record<string, unknown>) || {},
			} as any;
		}

		if (event === "tool.completed") {
			return {
				...base,
				type: "tool_completed",
				toolExecutionId: (data.toolId as string) || "",
				turnId: `turn-${turnNumber}`,
				toolName: "",
				success: true,
				durationMs: 0,
			} as any;
		}

		if (event === "tool.failed") {
			return {
				...base,
				type: "tool_completed",
				toolExecutionId: (data.toolId as string) || "",
				turnId: `turn-${turnNumber}`,
				toolName: "",
				success: false,
				durationMs: 0,
			} as any;
		}

		return null;
	}
}

/** Factory function. */
export function createHermesAgentAdapter(
	config?: HermesAgentAdapterConfig,
): HarnessDriver {
	return new HermesAgentAdapter(config);
}
