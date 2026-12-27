/**
 * OpenAI Codex harness adapter using @openai/codex-sdk.
 *
 * Implements HarnessDriver by embedding the Codex agent (CLI via the official
 * TypeScript SDK): startThread → run / runStreamed.
 *
 * @see https://github.com/openai/codex/tree/main/sdk/typescript
 */

import { HarnessAdapterBase } from "@omp-provider-capabilities/harness";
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

export class CodexAdapter extends HarnessAdapterBase implements HarnessDriver {
	readonly id = "codex";
	readonly name = "OpenAI Codex";

	private _apiKey: string | null = null;
	private _initialized = false;
	private _sessions = new Map<string, HarnessSession>();
	private _abortControllers = new Map<string, AbortController>();
	private _turnCounters = new Map<string, number>();
	private _usageStore = new Map<string, HarnessUsage>();
	private _sessionState = new Map<string, HarnessSessionState>();
	private _startTime = new Map<string, number>();

	/**
	 * Mark the adapter ready. Optional API key is forwarded to `Codex` options;
	 * ChatGPT / Codex CLI login also works when omitted.
	 */
	initialize(apiKey?: string): void {
		this._apiKey = apiKey ?? null;
		this._initialized = true;
	}

	capabilities(): HarnessCapabilities {
		return {
			persistentSessions: false,
			liveSteering: false,
			structuredEvents: true,
			cancellation: true,
			resumption: false,
			permissionHandling: false,
			usageReporting: true,
			modelSelection: true,
			workspaceIsolation: false,
			concurrentSessions: true,
			structuredOutput: false,
			protocol: "sdk",
		};
	}

	async start(request: HarnessTaskRequest): Promise<HarnessSession> {
		if (!this._initialized) {
			throw new Error("Codex adapter not initialized. Call initialize(apiKey?) first.");
		}

		const now = new Date().toISOString();
		const sessionId = `codex_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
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
		// Follow-up turns: call run() again on the same Thread in a later wave.
	}

	async status(session: HarnessSession): Promise<HarnessStatus> {
		const state = this._sessionState.get(session.id);
		if (!state) throw new Error(`Session ${session.id} not found`);
		const usage = this._usageStore.get(session.id);

		return {
			state,
			turnNumber: this._turnCounters.get(session.id) || 0,
			turnActive: state === "running",
			usage,
			...this._result(session.id),
		};
	}

	/** Stop a session. One that has already finished keeps its state and answer. */
	async cancel(session: HarnessSession): Promise<void> {
		const state = this._sessionState.get(session.id);
		if (!state) throw new Error(`Session ${session.id} not found`);
		if (state === "completed" || state === "failed" || state === "cancelled") return;

		const abortController = this._abortControllers.get(session.id);
		if (abortController) {
			abortController.abort();
			this._abortControllers.delete(session.id);
		}

		const now = new Date().toISOString();
		this._sessionState.set(session.id, "cancelled");
		for (const target of [session, this._sessions.get(session.id)]) {
			if (!target) continue;
			target.state = "cancelled";
			target.updatedAt = now;
		}

		const cancelledEvent: SessionCancelledEvent = {
			type: "session_cancelled",
			timestamp: now,
			sessionId: session.id,
		};
		this.emit("event", cancelledEvent);
	}

	async approve(_session: HarnessSession, _decision: ApprovalDecision): Promise<void> {
		// Codex approval policy is set on the thread options.
	}

	private async _runAgent(
		session: HarnessSession,
		request: HarnessTaskRequest,
		abortController: AbortController,
	): Promise<void> {
		if (abortController.signal.aborted) return;

		const now = new Date().toISOString();
		this._sessionState.set(session.id, "running");
		session.state = "running";
		session.updatedAt = now;

		let toolCallCount = 0;
		const turnId = `turn_${Date.now()}`;

		let streamError = "";

		try {
			const sdk = await import("@openai/codex-sdk").catch(() => null);
			if (!sdk?.Codex) {
				throw new Error("@openai/codex-sdk not installed. Run: npm install @openai/codex-sdk");
			}

			if (abortController.signal.aborted) return;

			const { Codex } = sdk;
			const codex = new Codex({
				...(this._apiKey ? { apiKey: this._apiKey } : {}),
			});

			const thread = codex.startThread({
				...(request.model ? { model: request.model } : {}),
				...(request.workspacePath
					? { workingDirectory: request.workspacePath, skipGitRepoCheck: true }
					: { skipGitRepoCheck: true }),
			});

			this._turnCounters.set(session.id, (this._turnCounters.get(session.id) || 0) + 1);
			const turnEvent: TurnStartedEvent = {
				type: "turn_started",
				timestamp: now,
				sessionId: session.id,
				turnId,
				turnNumber: this._turnCounters.get(session.id) || 1,
			};
			this.emit("event", turnEvent);

			const { events } = await thread.runStreamed(request.task, {
				signal: abortController.signal,
			});

			let finalResponse = "";
			let inputTokens = 0;
			let outputTokens = 0;
			let completed = false;

			for await (const event of events) {
				if (abortController.signal.aborted) break;

				if (event.type === "item.completed") {
					const item = event.item;
					if (item.type === "agent_message") {
						finalResponse = item.text;
						this.emit("event", {
							type: "message",
							timestamp: new Date().toISOString(),
							sessionId: session.id,
							turnId,
							text: item.text,
							isFinal: false,
						} as MessageEvent);
					} else if (item.type === "command_execution") {
						toolCallCount++;
						const execId = item.id || `exec_${toolCallCount}`;
						this.emit("event", {
							type: "tool_requested",
							timestamp: new Date().toISOString(),
							sessionId: session.id,
							turnId,
							toolExecutionId: execId,
							toolName: "command_execution",
							parameters: { command: item.command },
						} as ToolRequestedEvent);
						this.emit("event", {
							type: "tool_completed",
							timestamp: new Date().toISOString(),
							sessionId: session.id,
							turnId,
							toolExecutionId: execId,
							toolName: "command_execution",
							success: item.status !== "failed",
							durationMs: 0,
						} as ToolCompletedEvent);
					} else if (item.type === "mcp_tool_call") {
						toolCallCount++;
						const execId = item.id || `exec_${toolCallCount}`;
						this.emit("event", {
							type: "tool_requested",
							timestamp: new Date().toISOString(),
							sessionId: session.id,
							turnId,
							toolExecutionId: execId,
							toolName: `${item.server}/${item.tool}`,
							parameters: (item.arguments as Record<string, unknown>) || {},
						} as ToolRequestedEvent);
						this.emit("event", {
							type: "tool_completed",
							timestamp: new Date().toISOString(),
							sessionId: session.id,
							turnId,
							toolExecutionId: execId,
							toolName: `${item.server}/${item.tool}`,
							success: item.status !== "failed",
							durationMs: 0,
						} as ToolCompletedEvent);
					} else if (item.type === "file_change") {
						toolCallCount++;
						const execId = item.id || `exec_${toolCallCount}`;
						this.emit("event", {
							type: "tool_requested",
							timestamp: new Date().toISOString(),
							sessionId: session.id,
							turnId,
							toolExecutionId: execId,
							toolName: "file_change",
							parameters: { changes: item.changes },
						} as ToolRequestedEvent);
						this.emit("event", {
							type: "tool_completed",
							timestamp: new Date().toISOString(),
							sessionId: session.id,
							turnId,
							toolExecutionId: execId,
							toolName: "file_change",
							success: item.status !== "failed",
							durationMs: 0,
						} as ToolCompletedEvent);
					}
				} else if (event.type === "turn.completed") {
					completed = true;
					inputTokens = event.usage?.input_tokens ?? 0;
					outputTokens = event.usage?.output_tokens ?? 0;
				} else if (event.type === "turn.failed") {
					streamError = "";
					throw new Error(event.error?.message || "Codex turn failed");
				} else if (event.type === "error") {
					// Also sent while Codex reconnects, so it only counts if the turn never completes.
					streamError = event.message;
				}
			}

			if (abortController.signal.aborted) return;

			if (finalResponse) {
				this.emit("event", {
					type: "message",
					timestamp: new Date().toISOString(),
					sessionId: session.id,
					turnId,
					text: finalResponse,
					isFinal: true,
				} as MessageEvent);
			}

			if (abortController.signal.aborted) return;

			if (!completed) throw new Error(streamError || "Codex ended before the turn was complete");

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
			const reason = error instanceof Error ? error.message : String(error);
			// The CLI's exit error does not say what went wrong; the event before it does.
			this._handleError(session, streamError && streamError !== reason ? `${streamError} (${reason})` : reason);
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

	protected _forget(sessionId: string): void {
		this._sessions.delete(sessionId);
		this._abortControllers.delete(sessionId);
		this._turnCounters.delete(sessionId);
		this._usageStore.delete(sessionId);
		this._sessionState.delete(sessionId);
		this._startTime.delete(sessionId);
	}

	async dispose(): Promise<void> {
		for (const [, session] of this._sessions) {
			if (session.state === "running") {
				this.cancel(session).catch(() => {});
			}
		}
		this._clearLogs();
		this._sessions.clear();
		this._abortControllers.clear();
		this._turnCounters.clear();
		this._usageStore.clear();
		this._sessionState.clear();
		this._startTime.clear();
	}
}

export function createCodexAdapter(): CodexAdapter {
	return new CodexAdapter();
}
