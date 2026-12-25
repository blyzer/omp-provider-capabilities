/**
 * Muse Code harness adapter using @muse-code/sdk.
 *
 * Implements HarnessDriver using the official Muse Code SDK
 * for native session management via the Muse Session Protocol (MSP).
 *
 * @see https://github.com/meta-models/muse-code-sdk
 */

import { resolve } from "node:path";
import type { ApprovalHandler } from "@muse-code/sdk";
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

// ============================================================================
// Muse Code Harness Adapter
// ============================================================================

/** Refusals of an answer that came too late: the approval has moved on without it. */
const SETTLED_ELSEWHERE = new Set(["approvalAlreadyResolved", "approvalResolving", "approvalRequirementStale"]);

const KNOWN_SUBJECTS = new Set(["shell", "fileAccess", "network", "unixSocket", "process", "tool"]);

/** Show a Muse Code approval the way `ApprovalRequest` does. */
function describe(permission: Parameters<ApprovalHandler>[0]): ApprovalRequest {
  const { subject, toolName } = permission;
  // A shell command is approved one stage at a time, under the same approval id.
  const base = {
    id: `${permission.approvalId}:${permission.currentRequirementId.sourceIndex}`,
    name: toolName,
    parameters: { subject, args: permission.rawArgs },
  };
  switch (subject.kind) {
    case "shell":
      return { ...base, type: "command_execution", description: subject.command ?? toolName };
    case "fileAccess":
      return {
        ...base,
        type: subject.access === "write" ? "file_write" : "custom",
        description: `${subject.access === "write" ? "Write" : "Read"} ${subject.path}`,
      };
    case "network":
      return { ...base, type: "network_access", description: `Connect to ${subject.host}` };
    default:
      return { ...base, type: "tool_execution", description: `Run the tool ${toolName} (${subject.kind})` };
  }
}

export class MuseCodeAdapter extends HarnessAdapterBase implements HarnessDriver {
  readonly id = "muse-code";
  readonly name = "Meta Muse Code";

  private _sessions = new Map<string, HarnessSession>();
  private _abortControllers = new Map<string, AbortController>();
  private _turnCounters = new Map<string, number>();
  private _usageStore = new Map<string, HarnessUsage>();
  private _sessionState = new Map<string, HarnessSessionState>();
  private _startTime = new Map<string, number>();
  private _permissions: PermissionDesk;

  constructor(options: HarnessPermissionOptions = {}) {
    super();
    this._permissions = new PermissionDesk(options.permissions ?? "ask", (event) => this.emit("event", event));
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
      workspaceIsolation: true,
      concurrentSessions: true,
      structuredOutput: false,
      protocol: "sdk",
    };
  }

  async start(request: HarnessTaskRequest): Promise<HarnessSession> {
    const now = new Date().toISOString();
    const sessionId = `muse_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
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

    // Start the agent run in the background
    this._runAgent(session, request, abortController).catch((err) => {
      this._handleError(session, err.message || "Agent run failed");
    });

    return session;
  }

  async resume(session: HarnessSession): Promise<HarnessSession> {
    // Muse Code SDK supports session resumption via MuseClient.resumeSession()
    // The session ID from a previous run can be reused.
    const existing = this._sessions.get(session.id);
    if (existing) {
      return existing;
    }
    throw new Error(`Session ${session.id} not found`);
  }

  async send(_session: HarnessSession, _input: HarnessInput): Promise<void> {
    // The SDK manages conversation internally via runTurn().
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
    /** Ends the turn when a permission request cannot be answered. */
    const stuck = new AbortController();
    /** Aborted when the turn is over, so that nothing waits for an answer any more. */
    const ended = new AbortController();
    const turnId = `turn_${Date.now()}`;

    try {
      const sdk = await import("@muse-code/sdk").catch(() => null);
      if (!sdk?.MuseClient) {
        throw new Error("@muse-code/sdk not installed. Run: npm install @muse-code/sdk");
      }
      if (abortController.signal.aborted) return;

      this._turnCounters.set(session.id, (this._turnCounters.get(session.id) || 0) + 1);
      const turnEvent: TurnStartedEvent = {
        type: "turn_started",
        timestamp: now,
        sessionId: session.id,
        turnId,
        turnNumber: this._turnCounters.get(session.id) || 1,
      };
      this.emit("event", turnEvent);

      // Official MSP client: MuseClient.spawn → startSession → session.run
      const client = await sdk.MuseClient.spawn({
        args: ["serve"],
        clientInfo: { name: "omp_muse_code_harness", version: "0.4.1" },
        // Nobody can answer a question here, and Muse Code would wait for the answer.
        capabilities: { userInputDialogs: false },
      });

      try {
        if (abortController.signal.aborted) return;
        const museSession = await client.startSession({
          workspaceRoot: resolve(request.workspacePath || process.cwd()),
        });

        /** Requests that Muse has settled or moved past itself: nothing is left to answer. */
        const settled = new Set<string>();

        museSession.onApproval(async (permission) => {
          const offered = (decision: string) =>
            permission.availableChoices.filter((choice) => choice.decision === decision);
          // Grant this one request only, never the rest of the session or a saved rule.
          const once = offered("approved").find((choice) => choice.scope === "once");
          const { approved, reason } = await this._permissions.request(session.id, describe(permission), {
            // Muse asks clients not to approve a kind of request they do not know.
            needsPerson: !KNOWN_SUBJECTS.has(permission.subject.kind),
            cannotApprove: !once,
            signal: AbortSignal.any([abortController.signal, stuck.signal, ended.signal]),
          });
          if (approved && once) return { choiceId: once.choiceId };
          const refusal = offered("denied")[0] ?? offered("abort")[0];
          if (!refusal) {
            if (settled.has(describe(permission).id)) throw new Error("Muse Code settled this request itself");
            stuck.abort(new Error(`Muse Code offers no way to decline: ${describe(permission).description}`));
            throw stuck.signal.reason;
          }
          return { choiceId: refusal.choiceId, ...(reason && refusal.acceptsFeedback ? { feedback: reason } : {}) };
        });
        // An answer that did not get through leaves the agent waiting for good.
        museSession.onApprovalError((failure) => {
          if ([...settled].some((id) => id.startsWith(`${failure.approvalId}:`)) && failure.kind === "handlerThrew") return;
          const kind = failure.kind === "submitFailed" ? (failure.error as { kind?: string } | undefined)?.kind : undefined;
          if (kind && SETTLED_ELSEWHERE.has(kind)) return;
          stuck.abort(new Error(`Muse Code did not take the answer to a permission request: ${failure.kind}`));
        });

        // Muse can settle a request itself, for example when it times out. Ends with client.close().
        void (async () => {
          for await (const { frame } of museSession.events()) {
            if (frame.method !== "approval/resolved" && frame.method !== "approval/updated") continue;
            const { approvalId, policyResult, currentRequirementId } = frame.params as {
              approvalId: string;
              policyResult?: string;
              currentRequirementId?: { sourceIndex: number };
            };
            // An update moves on to the next stage, which is asked for separately.
            const current = `${approvalId}:${currentRequirementId?.sourceIndex}`;
            const over = (id: string) => id.startsWith(`${approvalId}:`) && id !== current;
            for (const { id } of this._permissions.status(session.id).pendingApprovals ?? []) if (over(id)) settled.add(id);
            this._permissions.withdraw(session.id, over, policyResult === "allow");
          }
        })().catch(() => {});

        if (request.model) {
          await museSession.setModel({ modelId: request.model });
        }

        const result = await museSession
          .run(request.task, { signal: AbortSignal.any([abortController.signal, stuck.signal]) })
          .catch((error) => {
            throw stuck.signal.aborted && !abortController.signal.aborted ? stuck.signal.reason : error;
          });
        ended.abort();
        if (stuck.signal.aborted && !abortController.signal.aborted) throw stuck.signal.reason;

        for (const item of result.items || []) {
          if (item.kind === "toolCall") {
            toolCallCount++;
            const execId = item.itemId || `exec_${toolCallCount}`;
            const toolName = item.tool || "unknown";
            let parameters: Record<string, unknown> = {};
            if (item.args) {
              try {
                parameters = JSON.parse(item.args) as Record<string, unknown>;
              } catch {
                parameters = { args: item.args };
              }
            }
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
              success: item.status !== "failed" && item.status !== "rejected",
              durationMs: item.durationMs || 0,
            } as ToolCompletedEvent);
          } else if (item.kind === "agentMessage" && item.text) {
            this.emit("event", {
              type: "message",
              timestamp: new Date().toISOString(),
              sessionId: session.id,
              turnId,
              text: item.text,
              isFinal: false,
            } as MessageEvent);
          }
        }

        if (result.finalText) {
          this.emit("event", {
            type: "message",
            timestamp: new Date().toISOString(),
            sessionId: session.id,
            turnId,
            text: result.finalText,
            isFinal: true,
          } as MessageEvent);
        }

        if (abortController.signal.aborted) return;
        // A failed turn resolves too; its outcome says how it ended.
        const { outcome } = result;
        if (outcome.kind !== "completed") throw new Error("Muse Code ended without running the task");
        if (outcome.params.terminal !== "completed") {
          const { error, reason, terminal } = outcome.params;
          throw new Error(error?.message || reason || `Muse Code ended the turn as ${terminal}`);
        }

        const usage: HarnessUsage = {
          inputTokens: result.usage?.inputTokens || 0,
          outputTokens: result.usage?.outputTokens || 0,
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
      } finally {
        try {
          await client.close();
        } catch {
          /* ignore */
        }
      }
    } catch (error) {
      ended.abort();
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

export function createMuseCodeAdapter(options?: HarnessPermissionOptions): MuseCodeAdapter {
  return new MuseCodeAdapter(options);
}
