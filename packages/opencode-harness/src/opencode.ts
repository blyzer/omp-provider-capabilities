/**
 * OpenCode harness adapter using @opencode/sdk.
 *
 * Implements HarnessDriver using the official OpenCode SDK
 * for native session management via HTTP client.
 *
 * @see https://github.com/anomalyco/opencode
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

// ============================================================================
// OpenCode Harness Adapter
// ============================================================================

interface ModelRef {
  providerID: string;
  id: string;
}

/** Split `provider/model`. The model's own id can contain slashes too. */
function parseModel(model: string): ModelRef {
  const slash = model.indexOf("/");
  if (slash < 1 || slash === model.length - 1) {
    throw new Error(`OpenCode needs the model as provider/model, for example anthropic/claude-sonnet-5-6; got "${model}"`);
  }
  return { providerID: model.slice(0, slash), id: model.slice(slash + 1) };
}

export class OpenCodeAdapter extends HarnessAdapterBase implements HarnessDriver {
  readonly id = "opencode";
  readonly name = "OpenCode";

  private _sessions = new Map<string, HarnessSession>();
  private _abortControllers = new Map<string, AbortController>();
  private _turnCounters = new Map<string, number>();
  private _usageStore = new Map<string, HarnessUsage>();
  private _sessionState = new Map<string, HarnessSessionState>();
  private _startTime = new Map<string, number>();
  private _opencodeSessionIds = new Map<string, string>();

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
      protocol: "sdk",
    };
  }

  async start(request: HarnessTaskRequest): Promise<HarnessSession> {
    const now = new Date().toISOString();
    const sessionId = `opencode_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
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

    const model = request.model ? parseModel(request.model) : undefined;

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
    this._runAgent(session, request, model, abortController).catch((err) => {
      this._handleError(session, err.message || "Agent run failed");
    });

    return session;
  }

  async resume(session: HarnessSession): Promise<HarnessSession> {
    const existing = this._sessions.get(session.id);
    if (existing) {
      return existing;
    }
    throw new Error(`Session ${session.id} not found`);
  }

  async send(_session: HarnessSession, _input: HarnessInput): Promise<void> {
    // The SDK manages conversation internally via session.prompt().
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
    // OpenCode SDK handles tool approvals internally.
  }

  private async _runAgent(
    session: HarnessSession,
    request: HarnessTaskRequest,
    model: ModelRef | undefined,
    abortController: AbortController,
  ): Promise<void> {
    if (abortController.signal.aborted) return;

    const now = new Date().toISOString();
    this._sessionState.set(session.id, "running");
    session.state = "running";
    session.updatedAt = now;

    const turnId = `turn_${Date.now()}`;

    try {
      const sdk = await import("@opencode/sdk").catch(() => null);
      if (!sdk?.OpenCode?.create) {
        throw new Error("@opencode/sdk not installed. Run: npm install @opencode/sdk");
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

      // Official embedded host: OpenCode.create → sessions.create / prompt / wait
      const client = await sdk.OpenCode.create();

      try {
        if (abortController.signal.aborted) return;
        const ocSession = await client.sessions.create({
          ...(request.workspacePath
            ? { location: { directory: request.workspacePath } }
            : {}),
          ...(model ? { model } : {}),
        });

        this._opencodeSessionIds.set(session.id, ocSession.id);

        if (abortController.signal.aborted) return;
        abortController.signal.addEventListener("abort", () => {
          void client.sessions.interrupt({ sessionID: ocSession.id }).catch(() => {});
        }, { once: true });

        await client.sessions.prompt({
          sessionID: ocSession.id,
          text: request.task,
        });

        if (abortController.signal.aborted) {
          // The first interrupt can have come before the turn had started.
          await client.sessions.interrupt({ sessionID: ocSession.id });
          return;
        }

        if (typeof client.sessions.wait === "function") {
          await client.sessions.wait({ sessionID: ocSession.id });
        }

        if (abortController.signal.aborted) return;

        const messages = await client.sessions.context({ sessionID: ocSession.id });
        if (abortController.signal.aborted) return;
        const replies = messages.filter((message) => message.type === "assistant");
        const last = replies.at(-1);
        const finalText = (last?.content ?? [])
          .flatMap((part) => (part.type === "text" ? [part.text] : []))
          .join("");

        if (finalText) {
          this.emit("event", {
            type: "message",
            timestamp: new Date().toISOString(),
            sessionId: session.id,
            turnId,
            text: finalText,
            isFinal: true,
          } as MessageEvent);
        }

        if (abortController.signal.aborted) return;

        if (last?.error) throw new Error(last.error.message);
        if (last?.finish === "length" || last?.finish === "content-filter" || last?.finish === "error") {
          throw new Error(`OpenCode stopped early: ${last.finish}`);
        }
        if (!last) {
          const hint = request.model ? `. Check that OpenCode knows the model ${request.model}` : "";
          throw new Error(`OpenCode ended the turn without an answer${hint}`);
        }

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
      } finally {
        try {
          await client.close();
        } catch {
          /* ignore */
        }
      }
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

  protected _forget(sessionId: string): void {
    this._sessions.delete(sessionId);
    this._abortControllers.delete(sessionId);
    this._turnCounters.delete(sessionId);
    this._usageStore.delete(sessionId);
    this._sessionState.delete(sessionId);
    this._startTime.delete(sessionId);
    this._opencodeSessionIds.delete(sessionId);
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
    this._opencodeSessionIds.clear();
  }
}

export function createOpenCodeAdapter(): OpenCodeAdapter {
  return new OpenCodeAdapter();
}
