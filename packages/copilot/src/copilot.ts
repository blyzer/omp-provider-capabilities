/**
 * GitHub Copilot harness adapter using @microsoft/copilot-sdk.
 *
 * Implements HarnessDriver with CopilotClient + CopilotSession
 * (coding-agent mode, JSON-RPC to the Copilot CLI runtime).
 *
 * @see https://www.npmjs.com/package/@microsoft/copilot-sdk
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

export class CopilotAdapter extends HarnessAdapterBase implements HarnessDriver {
	readonly id = "copilot";
	readonly name = "GitHub Copilot";

	private _sessions = new Map<string, HarnessSession>();
	private _abortControllers = new Map<string, AbortController>();
	private _turnCounters = new Map<string, number>();
	private _usageStore = new Map<string, HarnessUsage>();
	private _sessionState = new Map<string, HarnessSessionState>();
	private _startTime = new Map<string, number>();

	capabilities(): HarnessCapabilities {
		return {
			persistentSessions: false,
			liveSteering: false,
			structuredEvents: true,
			cancellation: true,
			resumption: false,
			permissionHandling: true,
			usageReporting: false,
			modelSelection: true,
			workspaceIsolation: true,
			concurrentSessions: true,
			structuredOutput: false,
			protocol: "sdk",
		};
	}

	async start(request: HarnessTaskRequest): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const sessionId = `copilot_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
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

	async send(_session: HarnessSession, _input: HarnessInput): Promise<void> {}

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

	async approve(_session: HarnessSession, _decision: ApprovalDecision): Promise<void> {}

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
		type CopilotSdk = typeof import("@microsoft/copilot-sdk");
		let client: InstanceType<CopilotSdk["CopilotClient"]> | null = null;
		let copilotSession: Awaited<
			ReturnType<InstanceType<CopilotSdk["CopilotClient"]>["createSession"]>
		> | null = null;

		try {
			const sdk = await import("@microsoft/copilot-sdk").catch(() => null);
			if (!sdk?.CopilotClient) {
				throw new Error("@microsoft/copilot-sdk not installed. Run: npm install @microsoft/copilot-sdk");
			}

			if (abortController.signal.aborted) return;

			const { CopilotClient, approveAll } = sdk;

			this._turnCounters.set(session.id, (this._turnCounters.get(session.id) || 0) + 1);
			const turnEvent: TurnStartedEvent = {
				type: "turn_started",
				timestamp: now,
				sessionId: session.id,
				turnId,
				turnNumber: this._turnCounters.get(session.id) || 1,
			};
			this.emit("event", turnEvent);

			client = new CopilotClient({ mode: "coding-agent" });
			await client.start();
			if (abortController.signal.aborted) return;

			copilotSession = await client.createSession({
				...(request.model ? { model: request.model } : {}),
				...(request.workspacePath ? { workingDirectory: request.workspacePath } : {}),
				...(approveAll ? { permissions: { onRequest: approveAll } } : {}),
			});

			if (abortController.signal.aborted) return;

			let output = "";
			const done = new Promise<void>((resolve, reject) => {
				const onAbort = () => {
					reject(Object.assign(new Error("Aborted"), { name: "AbortError" }));
				};
				if (abortController.signal.aborted) {
					onAbort();
					return;
				}
				abortController.signal.addEventListener("abort", onAbort, { once: true });

				copilotSession!.on("session.error", (event) => {
					if (event.agentId) return; // the main agent goes on without the sub-agent
					abortController.signal.removeEventListener("abort", onAbort);
					reject(new Error(event.data.message || "Copilot session failed"));
				});

				copilotSession!.on("assistant.message", (event) => {
					if (event.agentId) return; // written by a sub-agent
					const text = (event as { data?: { content?: string } })?.data?.content || "";
					if (text) {
						output = text; // the answer is the last message
						this.emit("event", {
							type: "message",
							timestamp: new Date().toISOString(),
							sessionId: session.id,
							turnId,
							text,
							isFinal: false,
						} as MessageEvent);
					}
				});

				copilotSession!.on("tool.execution_start", (event) => {
					toolCallCount++;
					const data = (event as { data?: { toolName?: string; toolCallId?: string; arguments?: unknown } })
						?.data;
					const execId = data?.toolCallId || `exec_${toolCallCount}`;
					this.emit("event", {
						type: "tool_requested",
						timestamp: new Date().toISOString(),
						sessionId: session.id,
						turnId,
						toolExecutionId: execId,
						toolName: data?.toolName || "unknown",
						parameters: (data?.arguments as Record<string, unknown>) || {},
					} as ToolRequestedEvent);
				});

				copilotSession!.on("tool.execution_complete", (event) => {
					const data = (event as { data?: { toolName?: string; toolCallId?: string; success?: boolean } })
						?.data;
					const execId = data?.toolCallId || `exec_${toolCallCount}`;
					this.emit("event", {
						type: "tool_completed",
						timestamp: new Date().toISOString(),
						sessionId: session.id,
						turnId,
						toolExecutionId: execId,
						toolName: data?.toolName || "unknown",
						success: data?.success !== false,
						durationMs: 0,
					} as ToolCompletedEvent);
				});

				copilotSession!.on("session.idle", (event) => {
					if (event.agentId) return;
					abortController.signal.removeEventListener("abort", onAbort);
					resolve();
				});
			});

			// Both at once: an error can arrive before send() has finished.
			await Promise.all([copilotSession.send({ prompt: request.task }), done]);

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

			if (abortController.signal.aborted) return;

			const usage: HarnessUsage = {
				inputTokens: 0,
				outputTokens: 0,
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
		} finally {
			try {
				await copilotSession?.disconnect();
			} catch {
				/* ignore */
			}
			try {
				await client?.stop();
			} catch {
				/* ignore */
			}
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

export function createCopilotAdapter(): CopilotAdapter {
	return new CopilotAdapter();
}
