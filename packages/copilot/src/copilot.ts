/**
 * GitHub Copilot harness adapter using @microsoft/copilot-sdk.
 *
 * Implements HarnessDriver with CopilotClient + CopilotSession
 * (coding-agent mode, JSON-RPC to the Copilot CLI runtime).
 *
 * @see https://www.npmjs.com/package/@microsoft/copilot-sdk
 */

import { randomUUID } from "node:crypto";
import type { PermissionRequest } from "@microsoft/copilot-sdk";
import { HarnessAdapterBase, PermissionDesk } from "@omp-provider-capabilities/harness";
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
	HarnessPermissionOptions,
	ApprovalDecision,
	ApprovalRequest,
	SessionCreatedEvent,
	TurnStartedEvent,
	MessageEvent,
	ToolRequestedEvent,
	ToolCompletedEvent,
	TurnCompletedEvent,
	TurnFailedEvent,
	SessionCancelledEvent,
} from "@omp-provider-capabilities/harness";

/** Show a Copilot permission request the way `ApprovalRequest` does. */
function describe(permission: PermissionRequest): ApprovalRequest {
	const base = { id: `permission_${randomUUID()}`, parameters: permission as unknown as Record<string, unknown> };
	switch (permission.kind) {
		case "shell":
			return { ...base, type: "command_execution", description: permission.fullCommandText };
		case "write":
			return { ...base, type: "file_write", description: `Write ${permission.fileName}` };
		case "read":
			return { ...base, type: "custom", description: `Read ${permission.path}` };
		case "url":
			return { ...base, type: "network_access", description: `Open ${permission.url}` };
		case "mcp":
			return {
				...base,
				type: "tool_execution",
				name: permission.toolName,
				description: `Run the tool ${permission.toolName} of ${permission.serverName}`,
			};
		case "custom-tool":
		case "hook":
			return { ...base, type: "tool_execution", name: permission.toolName, description: `Run the tool ${permission.toolName}` };
		default:
			return { ...base, type: "custom", description: `Permission: ${permission.kind}` };
	}
}

type ModelUsage = Partial<Pick<HarnessUsage, "inputTokens" | "outputTokens" | "cacheReadTokens" | "cacheWriteTokens">>;

export class CopilotAdapter extends HarnessAdapterBase implements HarnessDriver {
	readonly id = "copilot";
	readonly name = "GitHub Copilot";

	private _sessions = new Map<string, HarnessSession>();
	private _abortControllers = new Map<string, AbortController>();
	private _turnCounters = new Map<string, number>();
	private _usageStore = new Map<string, HarnessUsage>();
	private _sessionState = new Map<string, HarnessSessionState>();
	private _startTime = new Map<string, number>();
	private _permissions: PermissionDesk;
	/** Somebody answers with `approve()`, so a refusal is theirs. */
	private _attended: boolean;

	constructor(options: HarnessPermissionOptions = {}) {
		super();
		this._attended = (options.permissions ?? "ask") === "ask";
		this._permissions = new PermissionDesk(options.permissions ?? "ask", (event) => this.emit("event", event));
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
			workspaceIsolation: false,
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
			...this._permissions.status(session.id),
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

	/** Answer a request in `status().pendingApprovals`. */
	async approve(session: HarnessSession, decision: ApprovalDecision): Promise<void> {
		this._permissions.answer(session.id, decision);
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
		/** Aborted when the turn is over, so that nothing waits for an answer any more. */
		const ended = new AbortController();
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

			const { CopilotClient } = sdk;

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
				permissions: {
					onRequest: async (permission, invocation) => {
						// A managed policy can reserve a request for a person. The SDK's own approveAll respects that too.
						const needsPerson =
							invocation.managedSettingsEnabled === true ||
							permission.managedApprovalRequired === true ||
							(invocation.promptRequest as { managedApprovalRequired?: boolean } | undefined)?.managedApprovalRequired === true;
						const { approved, reason } = await this._permissions.request(session.id, describe(permission), {
							needsPerson,
							signal: AbortSignal.any([abortController.signal, ended.signal]),
						});
						if (approved) return { kind: "approve-once" };
						return this._attended ? { kind: "reject", ...(reason ? { feedback: reason } : {}) } : { kind: "user-not-available" };
					},
				},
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

				const count = (used: ModelUsage, requests = 1) => {
					const usage = this._usageStore.get(session.id);
					if (!usage) return;
					this._usageStore.set(session.id, {
						inputTokens: usage.inputTokens + (used.inputTokens ?? 0),
						outputTokens: usage.outputTokens + (used.outputTokens ?? 0),
						cacheReadTokens: (usage.cacheReadTokens ?? 0) + (used.cacheReadTokens ?? 0),
						cacheWriteTokens: (usage.cacheWriteTokens ?? 0) + (used.cacheWriteTokens ?? 0),
						requests: usage.requests + requests,
						durationMs: Date.now() - (this._startTime.get(session.id) ?? Date.now()),
					});
				};
				// One event for every model call, sub-agents' included, except those that shorten the conversation.
				copilotSession!.on("assistant.usage", ({ data }) => count(data));
				copilotSession!.on("session.compaction_complete", ({ data: { compactionTokensUsed: used } }) => {
					if (used) count(used, used.requestCount);
				});

				copilotSession!.on("session.idle", (event) => {
					if (event.agentId) return;
					abortController.signal.removeEventListener("abort", onAbort);
					resolve();
				});
			});

			// Both at once: an error can arrive before send() has finished.
			await Promise.all([copilotSession.send({ prompt: request.task }), done]);
			ended.abort();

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
				...(this._usageStore.get(session.id) ?? { inputTokens: 0, outputTokens: 0, requests: 0 }),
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
			ended.abort();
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
		this._permissions.forget(sessionId);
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
		this._permissions.clear();
	}
}

export function createCopilotAdapter(options?: HarnessPermissionOptions): CopilotAdapter {
	return new CopilotAdapter(options);
}
