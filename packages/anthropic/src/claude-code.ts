/**
 * Claude Code harness adapter using @anthropic-ai/claude-agent-sdk.
 *
 * Implements HarnessDriver using the official Claude Agent SDK for native
 * session management, tool calling, and streaming. This replaces the old
 * CLI wrapper approach with direct SDK integration.
 *
 * The SDK is the same runtime that powers Claude Code — exposed as a library.
 * It handles the full agent loop: tool calls, context management, permissions,
 * and automatic compaction.
 *
 * @see https://github.com/anthropics/claude-agent-sdk-typescript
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
  ApprovalDecision,
  ApprovalRequest,
  SessionCreatedEvent,
  TurnStartedEvent,
  MessageEvent,
  ToolRequestedEvent,
  ToolCompletedEvent,
  PermissionRequestedEvent,
  TurnCompletedEvent,
  TurnFailedEvent,
  SessionCancelledEvent,
  UsageEvent,
} from "@omp-provider-capabilities/harness";

/** Union of all specific event types */
type AnyHarnessEvent =
  | SessionCreatedEvent
  | TurnStartedEvent
  | MessageEvent
  | ToolRequestedEvent
  | ToolCompletedEvent
  | PermissionRequestedEvent
  | TurnCompletedEvent
  | TurnFailedEvent
  | SessionCancelledEvent
  | UsageEvent;

// ============================================================================
// Claude Code Harness Adapter
// ============================================================================

/**
 * Claude Code harness adapter using @anthropic-ai/claude-agent-sdk.
 *
 * Uses the SDK's query() function for the full agent loop instead of
 * spawning the Claude Code CLI. This provides:
 * - Native session management
 * - Real-time streaming of tool calls and results
 * - Permission handling
 * - Cost tracking
 * - Model selection
 */
export class ClaudeCodeAdapter extends EventEmitter implements HarnessDriver {
  readonly id = "claude-code";
  readonly name = "Claude Code";

  private _apiKey: string | null = null;
  private _sessions = new Map<string, HarnessSession>();
  private _abortControllers = new Map<string, AbortController>();
  private _sdkAvailable = false;
  private _turnCounters = new Map<string, number>();
  private _usageStore = new Map<string, HarnessUsage>();

  /**
   * Initialize the adapter with an API key.
   */
  initialize(apiKey: string): void {
    this._apiKey = apiKey;
    this._sdkAvailable = this._checkSDKAvailable();
  }

  /**
   * Check if the Claude Agent SDK is installed.
   */
  private _checkSDKAvailable(): boolean {
    try {
      // Dynamic import check — the package is an optional peer dependency
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      require.resolve("@anthropic-ai/claude-agent-sdk");
      return true;
    } catch {
      return false;
    }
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

  /**
   * Start a new Claude Code session.
   *
   * Uses the SDK's query() function to run the agent loop.
   */
  async start(request: HarnessTaskRequest): Promise<HarnessSession> {
    if (!this._apiKey) {
      throw new Error("Claude Code adapter not initialized. Set ANTHROPIC_API_KEY.");
    }
    if (!this._sdkAvailable) {
      throw new Error(
        "@anthropic-ai/claude-agent-sdk not installed. Run: npm install @anthropic-ai/claude-agent-sdk",
      );
    }

    const sessionId = `claude-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();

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
    this._turnCounters.set(sessionId, 0);
    const abortController = new AbortController();
    this._abortControllers.set(sessionId, abortController);

    // Start the agent loop in the background
    this._runAgentLoop(session, request, abortController.signal);

    return session;
  }

  /**
   * Run the agent loop using the SDK's query() function.
   */
  private async _runAgentLoop(
    session: HarnessSession,
    request: HarnessTaskRequest,
    signal: AbortSignal,
  ): Promise<void> {
    const sdk = await this._loadSDK();
    if (!sdk) return;

    const query = sdk.query;
    if (!query) {
      this._emit(session, {
        type: "turn_failed",
        timestamp: new Date().toISOString(),
        sessionId: session.id,
        turnId: "init",
        turnNumber: 0,
        error: "SDK query() function not found",
      });
      return;
    }

    // Update session state
    this._updateSessionState(session, "running");
    const turnNumber = (this._turnCounters.get(session.id) || 0) + 1;
    this._turnCounters.set(session.id, turnNumber);
    const turnId = `turn-${turnNumber}`;

    // Emit events
    this._emit(session, {
      type: "session_created",
      timestamp: new Date().toISOString(),
      sessionId: session.id,
      session,
    });

    this._emit(session, {
      type: "turn_started",
      timestamp: new Date().toISOString(),
      sessionId: session.id,
      turnId,
      turnNumber,
    });

    const startTime = Date.now();

    // Build SDK options
    const options: Record<string, unknown> = {
      cwd: request.workspacePath || process.cwd(),
      model: request.model,
      maxTurns: 50,
      permissionMode: "acceptEdits",
    };

    // Note: HarnessTaskRequest doesn't have instruction field.
    // System prompts would need to be part of the task itself.

    try {
      // Start the query stream
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-assignment
      const stream = (query as Function)({ prompt: request.task, options });

      let toolCallCount = 0;
      let inputTokens = 0;
      let outputTokens = 0;
      let costUsd = 0;

      // Consume the stream
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      for await (const message of stream) {
        if (signal.aborted) break;

        const typed = message as Record<string, unknown>;
        const msgType = typed.type as string;

        switch (msgType) {
          case "assistant": {
            const content = (typed.message as { content?: string })?.content || "";
            this._emit(session, {
              type: "message",
              timestamp: new Date().toISOString(),
              sessionId: session.id,
              turnId,
              text: content,
              isFinal: false,
            });
            break;
          }

          case "text": {
            this._emit(session, {
              type: "message",
              timestamp: new Date().toISOString(),
              sessionId: session.id,
              turnId,
              text: typed.text as string,
              isFinal: false,
            });
            break;
          }

          case "tool_use": {
            toolCallCount++;
            this._emit(session, {
              type: "tool_requested",
              timestamp: new Date().toISOString(),
              sessionId: session.id,
              toolExecutionId: typed.tool_use_id as string,
              turnId,
              toolName: typed.tool as string,
              parameters: typed.input as Record<string, unknown>,
            });
            break;
          }

          case "tool_result": {
            this._emit(session, {
              type: "tool_completed",
              timestamp: new Date().toISOString(),
              sessionId: session.id,
              toolExecutionId: typed.tool_use_id as string,
              turnId,
              toolName: "unknown",
              success: !(typed.is_error as boolean),
              durationMs: 0,
            });
            break;
          }

          case "permission": {
            const approval: ApprovalRequest = {
              id: typed.permission_id as string,
              type: "custom",
              description: typed.description as string,
              name: typed.type as string,
            };
            this._emit(session, {
              type: "permission_requested",
              timestamp: new Date().toISOString(),
              sessionId: session.id,
              approval,
            });
            break;
          }

          case "result": {
            const subtype = typed.subtype as string;
            if (subtype === "success") {
              this._updateSessionState(session, "completed");
              const usage: HarnessUsage = {
                inputTokens,
                outputTokens,
                cacheReadTokens: 0,
                cacheWriteTokens: 0,
                costUsd,
                requests: toolCallCount,
                durationMs: Date.now() - startTime,
              };
              this._usageStore.set(session.id, usage);
              this._emit(session, {
                type: "turn_completed",
                timestamp: new Date().toISOString(),
                sessionId: session.id,
                turnId,
                turnNumber,
                durationMs: usage.durationMs,
                usage,
              });
            } else {
              this._updateSessionState(session, "failed");
              this._emit(session, {
                type: "turn_failed",
                timestamp: new Date().toISOString(),
                sessionId: session.id,
                turnId,
                turnNumber,
                error: (typed.result as string) || "Agent failed",
              });
            }
            if (typed.total_cost_usd !== undefined) {
              costUsd = typed.total_cost_usd as number;
            }
            break;
          }

          case "usage": {
            inputTokens += (typed.input_tokens as number) || 0;
            outputTokens += (typed.output_tokens as number) || 0;
            const usage: HarnessUsage = {
              inputTokens,
              outputTokens,
              cacheReadTokens: 0,
              cacheWriteTokens: 0,
              costUsd,
              requests: toolCallCount,
              durationMs: Date.now() - startTime,
            };
            this._usageStore.set(session.id, usage);
            this._emit(session, {
              type: "usage",
              timestamp: new Date().toISOString(),
              sessionId: session.id,
              usage,
            });
            break;
          }

          case "error": {
            this._updateSessionState(session, "failed");
            this._emit(session, {
              type: "turn_failed",
              timestamp: new Date().toISOString(),
              sessionId: session.id,
              turnId,
              turnNumber,
              error: typed.error as string,
            });
            break;
          }
        }
      }

      // If we exited the loop without a result event (e.g., cancelled)
      if (signal.aborted && session.state === "running") {
        this._updateSessionState(session, "cancelled");
        this._emit(session, {
          type: "session_cancelled",
          timestamp: new Date().toISOString(),
          sessionId: session.id,
          reason: "Cancelled by user",
        });
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this._updateSessionState(session, "failed");
      this._emit(session, {
        type: "turn_failed",
        timestamp: new Date().toISOString(),
        sessionId: session.id,
        turnId,
        turnNumber,
        error: msg,
      });
    }
  }

  /**
   * Load the Claude Agent SDK dynamically.
   */
  private async _loadSDK(): Promise<Record<string, unknown> | null> {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call
      return (await import("@anthropic-ai/claude-agent-sdk")) as Record<string, unknown>;
    } catch {
      return null;
    }
  }

  /**
   * Send input to a running session.
   *
   * Note: Claude Agent SDK doesn't support mid-turn input injection.
   */
  async send(_session: HarnessSession, _input: HarnessInput): Promise<void> {
    throw new Error(
      "Mid-turn input not supported by Claude Agent SDK. Use a new session for follow-ups.",
    );
  }

  /**
   * Stream events from a session.
   */
  async *events(session: HarnessSession): AsyncIterable<HarnessEvent> {
    const eventQueue: HarnessEvent[] = [];
    let resolvePromise: (() => void) | null = null;
    let done = false;

    const handler = (event: HarnessEvent) => {
      if (done) return;
      eventQueue.push(event);
      if (resolvePromise) {
        resolvePromise();
        resolvePromise = null;
      }
    };

    this.on(`session:${session.id}`, handler);

    try {
      while (!done) {
        if (eventQueue.length > 0) {
          const event = eventQueue.shift();
          if (event) {
            if (
              event.type === "turn_completed" ||
              event.type === "turn_failed" ||
              event.type === "session_cancelled" ||
              event.type === "session_terminated"
            ) {
              done = true;
            }
            yield event;
          }
        } else {
          await new Promise<void>((resolve) => {
            resolvePromise = resolve;
            setTimeout(resolve, 5 * 60 * 1000);
          });
        }
      }
    } finally {
      this.off(`session:${session.id}`, handler);
    }
  }

  /**
   * Get the current status of a session.
   */
  async status(session: HarnessSession): Promise<HarnessStatus> {
    const current = this._sessions.get(session.id);
    if (!current) {
      throw new Error(`Session ${session.id} not found`);
    }

    return {
      state: current.state,
      turnActive: current.state === "running",
      usage: this._usageStore.get(session.id),
    };
  }

  /**
   * Cancel a running session.
   */
  async cancel(session: HarnessSession): Promise<void> {
    const abortController = this._abortControllers.get(session.id);
    if (abortController) {
      abortController.abort();
      this._abortControllers.delete(session.id);
    }
    this._updateSessionState(session, "cancelled");
  }

  /**
   * Approve or reject a permission request.
   *
   * Note: The SDK handles permissions internally via permissionMode.
   */
  async approve(_session: HarnessSession, _decision: ApprovalDecision): Promise<void> {
    // Permissions are handled by the SDK's permissionMode option.
  }

  /**
   * Clean up resources.
   */
  async dispose(): Promise<void> {
    for (const [, session] of this._sessions) {
      if (session.state === "running") {
        await this.cancel(session);
      }
    }
    this._sessions.clear();
    this._abortControllers.clear();
    this._turnCounters.clear();
    this._usageStore.clear();
  }

  // ============================================================================
  // Internal Helpers
  // ============================================================================

  private _updateSessionState(
    session: HarnessSession,
    state: HarnessSession["state"],
  ): void {
    session.state = state;
    session.updatedAt = new Date().toISOString();
    this._sessions.set(session.id, session);
  }

  private _emit(session: HarnessSession, event: AnyHarnessEvent): void {
    this.emit(`session:${session.id}`, event as HarnessEvent);
  }
}

/**
 * Factory function to create a Claude Code adapter.
 */
export function createClaudeCodeAdapter(apiKey?: string): ClaudeCodeAdapter {
  const adapter = new ClaudeCodeAdapter();
  const key = apiKey || process.env.ANTHROPIC_API_KEY || "";
  if (key) {
    adapter.initialize(key);
  }
  return adapter;
}
