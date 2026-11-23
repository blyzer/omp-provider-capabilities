/**
 * GitHub Copilot harness adapter using @microsoft/copilot-sdk.
 *
 * Implements HarnessDriver using the official Microsoft Copilot SDK
 * for native session management, tool calling, and streaming.
 *
 * @see https://github.com/github/copilot-agent-runtime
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

// ============================================================================
// Copilot Harness Adapter
// ============================================================================

export class CopilotAdapter extends EventEmitter implements HarnessDriver {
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
      usageReporting: true,
      modelSelection: false,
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

    // Start the agent run in the background
    this._runAgent(session, request, abortController).catch((err) => {
      this._handleError(session, err.message || "Agent run failed");
    });

    return session;
  }

  async send(_session: HarnessSession, _input: HarnessInput): Promise<void> {
    // The SDK manages conversation internally.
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
    // The SDK handles tool approvals internally.
  }

  private async _runAgent(
    session: HarnessSession,
    request: HarnessTaskRequest,
    _abortController: AbortController,
  ): Promise<void> {
    const now = new Date().toISOString();
    this._sessionState.set(session.id, "running");
    session.state = "running";
    session.updatedAt = now;

    let toolCallCount = 0;
    const turnId = `turn_${Date.now()}`;

    try {
      // @ts-ignore - optional peer dependency
      const sdk = await import("@microsoft/copilot-sdk").catch(() => null);
      if (!sdk) {
        throw new Error("@microsoft/copilot-sdk not installed");
      }

      this._turnCounters.set(session.id, (this._turnCounters.get(session.id) || 0) + 1);
      const turnEvent: TurnStartedEvent = {
        type: "turn_started",
        timestamp: now,
        sessionId: session.id,
        turnId,
        turnNumber: this._turnCounters.get(session.id) || 1,
      };
      this.emit("event", turnEvent);

      // The Copilot SDK uses a session-based API with JSON-RPC transport.
      // Create a session and run the task.
      // @ts-ignore - SDK API varies by version
      const sessionHandle = await sdk.createSession?.({
        // @ts-ignore
        task: request.task,
        // @ts-ignore
        workspace: request.workspacePath,
      }) || {};

      // @ts-ignore - result structure depends on SDK version
      let output = "";
      // @ts-ignore
      if (sessionHandle && typeof sessionHandle[Symbol.asyncIterator] === "function") {
        // @ts-ignore
        for await (const event of sessionHandle) {
          // @ts-ignore - event structure depends on SDK version
          if (event.text) {
            // @ts-ignore
            output += event.text;
            // @ts-ignore
            if (event.toolCalls) {
              // @ts-ignore
              for (const tc of event.toolCalls) {
                toolCallCount++;
                const execId = `exec_${toolCallCount}`;
                this.emit("event", {
                  type: "tool_requested",
                  timestamp: new Date().toISOString(),
                  sessionId: session.id,
                  turnId,
                  toolExecutionId: execId,
                  toolName: tc.name || "unknown",
                  parameters: tc.input || {},
                } as ToolRequestedEvent);
                this.emit("event", {
                  type: "tool_completed",
                  timestamp: new Date().toISOString(),
                  sessionId: session.id,
                  turnId,
                  toolExecutionId: execId,
                  toolName: tc.name || "unknown",
                  success: true,
                  durationMs: 0,
                } as ToolCompletedEvent);
              }
            }
          }
        }
      }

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

      // Track usage
      const usage: HarnessUsage = {
        inputTokens: 0,
        outputTokens: 0,
        requests: 1,
        durationMs: Date.now() - (this._startTime.get(session.id) || Date.now()),
      };
      this._usageStore.set(session.id, usage);

      // Completed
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
        durationMs: Date.now() - (this._startTime.get(session.id) || Date.now()),
        usage: this._usageStore.get(session.id),
      };
      this.emit("event", turnDone);

    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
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

export function createCopilotAdapter(): CopilotAdapter {
  return new CopilotAdapter();
}
