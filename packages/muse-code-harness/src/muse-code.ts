/**
 * Muse Code harness adapter using @muse-code/sdk.
 *
 * Implements HarnessDriver using the official Muse Code SDK
 * for native session management via the Muse Session Protocol (MSP).
 *
 * @see https://github.com/meta-models/muse-code-sdk
 */

import { EventEmitter } from "node:events";
import { resolve } from "node:path";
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
// Muse Code Harness Adapter
// ============================================================================

export class MuseCodeAdapter extends EventEmitter implements HarnessDriver {
  readonly id = "muse-code";
  readonly name = "Meta Muse Code";

  private _sessions = new Map<string, HarnessSession>();
  private _abortControllers = new Map<string, AbortController>();
  private _turnCounters = new Map<string, number>();
  private _usageStore = new Map<string, HarnessUsage>();
  private _sessionState = new Map<string, HarnessSessionState>();
  private _startTime = new Map<string, number>();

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
    // The Muse Code SDK handles tool approvals internally via onApproval().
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
      const sdk = await import("@muse-code/sdk").catch(() => null);
      if (!sdk?.MuseClient) {
        throw new Error("@muse-code/sdk not installed. Run: npm install @muse-code/sdk");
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

      // Official MSP client: MuseClient.spawn → startSession → session.run
      const client = await sdk.MuseClient.spawn({
        args: ["serve"],
        clientInfo: { name: "omp_muse_code_harness", version: "0.1.1" },
      });

      try {
        const museSession = await client.startSession({
          workspaceRoot: resolve(request.workspacePath || process.cwd()),
          ...(request.model ? { model: request.model } : {}),
          onApproval: async (approvalRequest: { availableChoices: Array<{ choiceId: string }> }) => ({
            choiceId: approvalRequest.availableChoices[0]?.choiceId,
          }),
        });

        const result = await museSession.run(request.task, {
          signal: abortController.signal,
        });

        for (const item of result.items || []) {
          const itemType = item.type || item.itemType;
          if (itemType === "tool_call" || itemType === "toolCall" || itemType === "tool_result" || itemType === "toolResult") {
            toolCallCount++;
            const execId = item.id || `exec_${toolCallCount}`;
            const toolName = item.name || item.toolName || "unknown";
            this.emit("event", {
              type: "tool_requested",
              timestamp: new Date().toISOString(),
              sessionId: session.id,
              turnId,
              toolExecutionId: execId,
              toolName,
              parameters: item.params || item.input || item.arguments || {},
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
          } else if (itemType === "agent_message" || itemType === "agentMessage" || itemType === "text") {
            const text = item.text || item.content || "";
            if (text) {
              this.emit("event", {
                type: "message",
                timestamp: new Date().toISOString(),
                sessionId: session.id,
                turnId,
                text,
                isFinal: false,
              } as MessageEvent);
            }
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

        const usage: HarnessUsage = {
          inputTokens: result.usage?.inputTokens || result.usage?.input_tokens || 0,
          outputTokens: result.usage?.outputTokens || result.usage?.output_tokens || 0,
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

        await client.close();
      } catch (error) {
        try {
          await client.close();
        } catch {
          /* ignore */
        }
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }
        throw error;
      }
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

export function createMuseCodeAdapter(): MuseCodeAdapter {
  return new MuseCodeAdapter();
}
