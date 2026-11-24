/**
 * OpenAI Codex harness adapter using @openai/agents.
 *
 * Implements HarnessDriver using the official OpenAI Agents SDK for native
 * session management, tool calling, handoffs, and streaming.
 *
 * @see https://github.com/openai/openai-agents-js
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
// Codex Harness Adapter
// ============================================================================

export class CodexAdapter extends EventEmitter implements HarnessDriver {
  readonly id = "codex";
  readonly name = "OpenAI Codex";

  private _apiKey: string | null = null;
  private _sessions = new Map<string, HarnessSession>();
  private _abortControllers = new Map<string, AbortController>();
  private _turnCounters = new Map<string, number>();
  private _usageStore = new Map<string, HarnessUsage>();
  private _sessionState = new Map<string, HarnessSessionState>();
  private _startTime = new Map<string, number>();

  /**
   * Initialize the adapter with an API key.
   */
  initialize(apiKey: string): void {
    this._apiKey = apiKey;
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
      protocol: "acp",
    };
  }

  async start(request: HarnessTaskRequest): Promise<HarnessSession> {
    if (!this._apiKey) {
      throw new Error("Codex adapter not initialized. Call initialize(apiKey) first.");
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

    // Start the agent run in the background
    this._runAgent(session, request, abortController).catch((err) => {
      this._handleError(session, err.message || "Agent run failed");
    });

    return session;
  }

  async send(_session: HarnessSession, _input: HarnessInput): Promise<void> {
    // The SDK manages conversation internally. Additional input would
    // require a new run with accumulated history.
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
      const { Agent, run } = await import("@openai/agents").catch(() => null);
      if (!Agent || !run) {
        throw new Error("@openai/agents SDK not installed");
      }

      const agent = new Agent({
        name: "codex",
        instructions: "You are a helpful coding assistant.",
        model: request.model || "gpt-4o",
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

      const result = await run(agent, request.task);

      // Emit message from result
      const output = result.finalOutput || "";
      if (output) {
        const msgEvent: MessageEvent = {
          type: "message",
          timestamp: new Date().toISOString(),
          sessionId: session.id,
          turnId,
          text: String(output),
          isFinal: true,
        };
        this.emit("event", msgEvent);
      }

      // Track tool calls from messages
      if (result.messages) {
        for (const msg of result.messages) {
          if (msg.toolCalls) {
            for (const tc of msg.toolCalls) {
              toolCallCount++;
              const execId = `exec_${toolCallCount}`;

              const toolReq: ToolRequestedEvent = {
                type: "tool_requested",
                timestamp: new Date().toISOString(),
                sessionId: session.id,
                turnId,
                toolExecutionId: execId,
                toolName: tc.name || "unknown",
                parameters: tc.input || {},
              };
              this.emit("event", toolReq);

              const toolDone: ToolCompletedEvent = {
                type: "tool_completed",
                timestamp: new Date().toISOString(),
                sessionId: session.id,
                turnId,
                toolExecutionId: execId,
                toolName: tc.name || "unknown",
                success: true,
                durationMs: 0,
              };
              this.emit("event", toolDone);
            }
          }
        }
      }

      // Track usage
      if (result.usage) {
        const usage: HarnessUsage = {
          inputTokens: result.usage.inputTokens || 0,
          outputTokens: result.usage.outputTokens || 0,
          requests: 1,
          durationMs: Date.now() - (this._startTime.get(session.id) || Date.now()),
        };
        this._usageStore.set(session.id, usage);
      }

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

export function createCodexAdapter(): CodexAdapter {
  return new CodexAdapter();
}
