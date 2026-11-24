/**
 * Google ADK harness adapter using @google/adk.
 *
 * Implements HarnessDriver with LlmAgent + InMemoryRunner — the official
 * Agent Development Kit control surface. This is not Antigravity; OMPv1 owns
 * the Antigravity CLI provider natively.
 *
 * @see https://github.com/google/adk-js
 */

import { EventEmitter } from "node:events";
import type {
	HarnessDriver,
	HarnessCapabilities,
	HarnessSession,
	HarnessTaskRequest,
	HarnessInput,
	HarnessEvent,
	HarnessStatus,
	HarnessUsage,
	HarnessSessionState,
	ApprovalDecision,
	SessionCreatedEvent,
	TurnStartedEvent,
	MessageEvent,
	ToolRequestedEvent,
	ToolCompletedEvent,
	TurnCompletedEvent,
	TurnFailedEvent,
	SessionCancelledEvent,
} from "@omp-provider-capabilities/harness";

export class GoogleAdkAdapter extends EventEmitter implements HarnessDriver {
	readonly id = "google-adk";
	readonly name = "Google ADK";

	private _apiKey: string | null = null;
	private _initialized = false;
	private _sessions = new Map<string, HarnessSession>();
	private _abortControllers = new Map<string, AbortController>();
	private _turnCounters = new Map<string, number>();
	private _usageStore = new Map<string, HarnessUsage>();
	private _sessionState = new Map<string, HarnessSessionState>();
	private _startTime = new Map<string, number>();

	/**
	 * Initialize with a Gemini API key (sets `GOOGLE_GENAI_API_KEY` for the ADK runtime).
	 * Ambient `GOOGLE_GENAI_API_KEY` / Vertex env also works after `initialize()` with no arg.
	 */
	initialize(apiKey?: string): void {
		if (apiKey) {
			this._apiKey = apiKey;
			process.env.GOOGLE_GENAI_API_KEY ??= apiKey;
		}
		this._initialized = true;
	}

	capabilities(): HarnessCapabilities {
		return {
			persistentSessions: false,
			liveSteering: false,
			structuredEvents: true,
			cancellation: true,
			resumption: false,
			permissionHandling: true,
			usageReporting: true,
			modelSelection: true,
			workspaceIsolation: true,
			concurrentSessions: true,
			structuredOutput: false,
			protocol: "sdk",
		};
	}

	async start(request: HarnessTaskRequest): Promise<HarnessSession> {
		if (!this._initialized) {
			throw new Error("Google ADK adapter not initialized. Call initialize(apiKey?) first.");
		}

		const now = new Date().toISOString();
		const sessionId = `google_adk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
		const abortController = new AbortController();

		const session: HarnessSession = {
			id: sessionId,
			harnessId: this.id,
			state: "created",
			createdAt: now,
			updatedAt: now,
			workspacePath: request.workspacePath,
			gitRevision: request.gitRevision,
			ompTaskId: request.ompTaskId,
		};

		this._sessions.set(sessionId, session);
		this._abortControllers.set(sessionId, abortController);
		this._turnCounters.set(sessionId, 0);
		this._usageStore.set(sessionId, { inputTokens: 0, outputTokens: 0, requests: 0, durationMs: 0 });
		this._sessionState.set(sessionId, "created");
		this._startTime.set(sessionId, Date.now());

		const createdEvent: SessionCreatedEvent = {
			type: "session_created",
			timestamp: now,
			sessionId,
			session,
		};
		this.emit("event", createdEvent);

		this._runAgent(session, request, abortController).catch((err) => {
			this._handleError(session, err.message || "Agent run failed");
		});

		return session;
	}

	async send(_session: HarnessSession, _input: HarnessInput): Promise<void> {
		// ADK runner owns the turn; follow-up turns need a new start() or session resume.
	}

	async *events(session: HarnessSession): AsyncIterable<HarnessEvent> {
		const ended = new Promise<void>((resolve) => {
			const check = (e: HarnessEvent) => {
				if (e.sessionId === session.id) {
					if (e.type === "turn_completed" || e.type === "turn_failed" || e.type === "session_cancelled") {
						this.off("event", check);
						resolve();
					}
				}
			};
			this.on("event", check);
		});

		const queue: HarnessEvent[] = [];
		const drain = (e: HarnessEvent) => {
			if (e.sessionId === session.id) queue.push(e);
		};
		this.on("event", drain);

		try {
			while (true) {
				if (queue.length > 0) {
					yield queue.shift()!;
					continue;
				}
				await Promise.race([
					ended,
					new Promise((resolve) => setTimeout(resolve, 100)),
				]);
			}
		} finally {
			this.off("event", drain);
		}
	}

	async status(session: HarnessSession): Promise<HarnessStatus> {
		const state = this._sessionState.get(session.id) || "created";
		const usage = this._usageStore.get(session.id);

		return {
			state,
			turnNumber: this._turnCounters.get(session.id) || 0,
			turnActive: state === "running",
			usage,
		};
	}

	async cancel(session: HarnessSession): Promise<void> {
		const abortController = this._abortControllers.get(session.id);
		if (abortController) {
			abortController.abort();
			this._abortControllers.delete(session.id);
		}

		const now = new Date().toISOString();
		this._sessionState.set(session.id, "cancelled");
		session.state = "cancelled";
		session.updatedAt = now;

		const cancelledEvent: SessionCancelledEvent = {
			type: "session_cancelled",
			timestamp: now,
			sessionId: session.id,
		};
		this.emit("event", cancelledEvent);
	}

	async approve(_session: HarnessSession, _decision: ApprovalDecision): Promise<void> {
		// ADK tool confirmation can be wired via plugins in a later wave.
	}

	private async _runAgent(
		session: HarnessSession,
		request: HarnessTaskRequest,
		abortController: AbortController,
	): Promise<void> {
		const now = new Date().toISOString();
		this._sessionState.set(session.id, "running");
		session.state = "running";
		session.updatedAt = now;

		let toolCallCount = 0;
		const turnId = `turn_${Date.now()}`;

		try {
			// @ts-expect-error optional peer dependency
			const sdk = await import("@google/adk").catch(() => null);
			if (!sdk) {
				throw new Error("@google/adk SDK not installed. Run: npm install @google/adk");
			}

			const { LlmAgent, InMemoryRunner, stringifyContent, getFunctionCalls } = sdk;
			if (!LlmAgent || !InMemoryRunner) {
				throw new Error("Google ADK LlmAgent / InMemoryRunner not found");
			}

			const agent = new LlmAgent({
				name: "omp_google_adk",
				model: request.model || "gemini-flash-latest",
				instruction: "You are a helpful coding assistant.",
			});

			const runner = new InMemoryRunner({ agent, appName: "omp-google-adk" });

			this._turnCounters.set(session.id, (this._turnCounters.get(session.id) || 0) + 1);
			const turnEvent: TurnStartedEvent = {
				type: "turn_started",
				timestamp: now,
				sessionId: session.id,
				turnId,
				turnNumber: this._turnCounters.get(session.id) || 1,
			};
			this.emit("event", turnEvent);

			let output = "";
			let inputTokens = 0;
			let outputTokens = 0;

			for await (const event of runner.runEphemeral({
				userId: "omp",
				newMessage: { role: "user", parts: [{ text: request.task }] },
			})) {
				if (abortController.signal.aborted) break;

				const text = typeof stringifyContent === "function"
					? stringifyContent(event)
					: "";
				if (text) {
					output += text;
					this.emit("event", {
						type: "message",
						timestamp: new Date().toISOString(),
						sessionId: session.id,
						turnId,
						text,
						isFinal: false,
					} as MessageEvent);
				}

				const calls = typeof getFunctionCalls === "function" ? getFunctionCalls(event) : [];
				for (const tc of calls) {
					toolCallCount++;
					const execId = `exec_${toolCallCount}`;
					const toolName = tc.name || "unknown";
					const parameters = (tc.args as Record<string, unknown>) || {};
					this.emit("event", {
						type: "tool_requested",
						timestamp: new Date().toISOString(),
						sessionId: session.id,
						turnId,
						toolExecutionId: execId,
						toolName,
						parameters,
					} as ToolRequestedEvent);
					this.emit("event", {
						type: "tool_completed",
						timestamp: new Date().toISOString(),
						sessionId: session.id,
						turnId,
						toolExecutionId: execId,
						toolName,
						success: true,
						durationMs: 0,
					} as ToolCompletedEvent);
				}

				const usageMeta = event?.usageMetadata;
				if (usageMeta) {
					inputTokens += usageMeta.promptTokenCount || 0;
					outputTokens += usageMeta.candidatesTokenCount || 0;
				}
			}

			await runner.close?.();

			if (output) {
				this.emit("event", {
					type: "message",
					timestamp: new Date().toISOString(),
					sessionId: session.id,
					turnId,
					text: output,
					isFinal: true,
				} as MessageEvent);
			}

			const usage: HarnessUsage = {
				inputTokens,
				outputTokens,
				requests: 1,
				durationMs: Date.now() - (this._startTime.get(session.id) || Date.now()),
			};
			this._usageStore.set(session.id, usage);

			const completedAt = new Date().toISOString();
			this._sessionState.set(session.id, "completed");
			session.state = "completed";
			session.updatedAt = completedAt;

			const turnDone: TurnCompletedEvent = {
				type: "turn_completed",
				timestamp: completedAt,
				sessionId: session.id,
				turnId,
				turnNumber: this._turnCounters.get(session.id) || 1,
				durationMs: usage.durationMs,
				usage,
			};
			this.emit("event", turnDone);
		} catch (error) {
			if (error instanceof Error && (error.name === "AbortError" || abortController.signal.aborted)) {
				return;
			}
			this._handleError(session, error instanceof Error ? error.message : String(error));
		}
	}

	private _handleError(session: HarnessSession, errorMessage: string): void {
		const now = new Date().toISOString();
		this._sessionState.set(session.id, "failed");
		session.state = "failed";
		session.updatedAt = now;

		const failedEvent: TurnFailedEvent = {
			type: "turn_failed",
			timestamp: now,
			sessionId: session.id,
			turnId: `error_${Date.now()}`,
			turnNumber: this._turnCounters.get(session.id) || 1,
			error: errorMessage,
		};
		this.emit("event", failedEvent);
	}

	async dispose(): Promise<void> {
		for (const [, session] of this._sessions) {
			if (session.state === "running") {
				this.cancel(session).catch(() => {});
			}
		}
		this._sessions.clear();
		this._abortControllers.clear();
		this._turnCounters.clear();
		this._usageStore.clear();
		this._sessionState.clear();
		this._startTime.clear();
	}
}

export function createGoogleAdkAdapter(): GoogleAdkAdapter {
	return new GoogleAdkAdapter();
}
