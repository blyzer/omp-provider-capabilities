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

import type { SDKResultMessage } from "@anthropic-ai/claude-agent-sdk";
import { HarnessAdapterBase } from "@omp-provider-capabilities/harness";
import type {
  HarnessDriver,
  HarnessCapabilities,
  HarnessSession,
  HarnessTaskRequest,
  HarnessInput,
  HarnessStatus,
  HarnessUsage,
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

/** Union of all specific event types */
type AnyHarnessEvent =
  | SessionCreatedEvent
  | TurnStartedEvent
  | MessageEvent
  | ToolRequestedEvent
  | ToolCompletedEvent
  | TurnCompletedEvent
  | TurnFailedEvent
  | SessionCancelledEvent;

/** What a refused tool call would have done. */
function describe(toolName: string, input: Record<string, unknown> = {}): string {
  const target = input.file_path ?? input.notebook_path;
  if (typeof input.command === "string") return input.command;
  if (typeof target === "string") return `${toolName} ${target}`;
  if (typeof input.url === "string") return `Open ${input.url}`;
  return `Run the tool ${toolName}`;
}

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
 * - Cost tracking
 * - Model selection
 */
export class ClaudeCodeAdapter extends HarnessAdapterBase implements HarnessDriver {
  readonly id = "claude-code";
  readonly name = "Claude Code";

  private _apiKey: string | null = null;
  private _sessions = new Map<string, HarnessSession>();
  private _abortControllers = new Map<string, AbortController>();
  private _sdkAvailable = false;
  private _turnCounters = new Map<string, number>();
  private _usageStore = new Map<string, HarnessUsage>();
  private _declined = new Map<string, Map<string, string>>();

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
      permissionHandling: false,
      usageReporting: true,
      modelSelection: true,
      workspaceIsolation: false,
      concurrentSessions: true,
      structuredOutput: false,
      protocol: "sdk",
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

    this._usageStore.set(sessionId, { inputTokens: 0, outputTokens: 0, requests: 0, durationMs: 0 });

    // Start the agent loop in the background
    void this._runAgentLoop(session, request, abortController);

    return session;
  }

  /**
   * Run the agent loop using the SDK's query() function.
   */
  private async _runAgentLoop(
    session: HarnessSession,
    request: HarnessTaskRequest,
    abortController: AbortController,
  ): Promise<void> {
    const { signal } = abortController;
    const turnNumber = 1;
    const turnId = `turn-${turnNumber}`;
    const startTime = Date.now();
    const base = () => ({ timestamp: new Date().toISOString(), sessionId: session.id });

    this._updateSessionState(session, "running");
    this._turnCounters.set(session.id, turnNumber);
    this._emit(session, { type: "session_created", ...base(), session });
    if (signal.aborted) return; // cancelled by a listener
    this._emit(session, { type: "turn_started", ...base(), turnId, turnNumber });

    const toolNames = new Map<string, string>();
    const toolInputs = new Map<string, Record<string, unknown>>();
    /** Refused tool calls by id: each one is reported when it happens and again in the result. */
    const declined = new Map<string, string>();
    this._declined.set(session.id, declined);
    try {
      const sdk = await this._loadSDK();
      if (!sdk?.query) {
        throw new Error(
          "@anthropic-ai/claude-agent-sdk could not be loaded. Run: npm install @anthropic-ai/claude-agent-sdk",
        );
      }
      if (signal.aborted) return;

      const stream = sdk.query({
        prompt: request.task,
        options: {
          cwd: request.workspacePath || process.cwd(),
          ...(request.model ? { model: request.model } : {}),
          maxTurns: 50,
          permissionMode: "acceptEdits",
          abortController,
        },
      });

      let result: SDKResultMessage | undefined;
      try {
        for await (const message of stream) {
          if (signal.aborted) return;

          if (message.type === "assistant") {
            for (const block of message.message.content) {
              if (block.type === "tool_use") toolInputs.set(block.id, (block.input ?? {}) as Record<string, unknown>);
            }
            // A message with a parent was written by a subagent.
            if (message.parent_tool_use_id) continue;
            for (const block of message.message.content) {
              if (block.type === "text" && block.text) {
                this._emit(session, { type: "message", ...base(), turnId, text: block.text, isFinal: false });
              } else if (block.type === "tool_use") {
                toolNames.set(block.id, block.name);
                this._emit(session, {
                  type: "tool_requested",
                  ...base(),
                  turnId,
                  toolExecutionId: block.id,
                  toolName: block.name,
                  parameters: (block.input ?? {}) as Record<string, unknown>,
                });
              }
            }
          } else if (message.type === "user") {
            const content = message.message.content;
            if (message.parent_tool_use_id || typeof content === "string") continue;
            for (const block of content) {
              if (block.type !== "tool_result") continue;
              this._emit(session, {
                type: "tool_completed",
                ...base(),
                turnId,
                toolExecutionId: block.tool_use_id,
                toolName: toolNames.get(block.tool_use_id) ?? "unknown",
                success: !block.is_error,
                durationMs: 0,
              });
            }
          } else if (message.type === "system" && message.subtype === "permission_denied") {
            declined.set(message.tool_use_id, describe(message.tool_name, toolInputs.get(message.tool_use_id)));
          } else if (message.type === "result") {
            result = message;
            for (const denial of message.permission_denials ?? []) {
              declined.set(denial.tool_use_id, describe(denial.tool_name, denial.tool_input));
            }
          }
        }
      } catch (error) {
        // The SDK can throw after a failed result; the result says more.
        if (!result) throw error;
      }
      if (signal.aborted) return;
      if (!result) throw new Error("Claude Code ended without a result");

      const usage: HarnessUsage = {
        inputTokens: result.usage.input_tokens,
        outputTokens: result.usage.output_tokens,
        cacheReadTokens: result.usage.cache_read_input_tokens,
        cacheWriteTokens: result.usage.cache_creation_input_tokens,
        costUsd: result.total_cost_usd,
        requests: result.num_turns,
        durationMs: Date.now() - startTime,
      };
      this._usageStore.set(session.id, usage);

      if (result.subtype !== "success") {
        throw new Error(result.errors.join("\n") || `Claude Code stopped: ${result.subtype}`);
      }
      // An API error also ends as "success", with the error in place of the answer.
      if (result.is_error) throw new Error(result.result || "Claude Code failed");

      this._emit(session, { type: "message", ...base(), turnId, text: result.result, isFinal: true });
      if (signal.aborted) return;
      this._updateSessionState(session, "completed");
      this._emit(session, {
        type: "turn_completed",
        ...base(),
        turnId,
        turnNumber,
        durationMs: usage.durationMs,
        usage,
      });
    } catch (error) {
      if (signal.aborted) return; // cancel() has already ended the session
      this._updateSessionState(session, "failed");
      this._emit(session, {
        type: "turn_failed",
        ...base(),
        turnId,
        turnNumber,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /** Load the Claude Agent SDK, an optional peer dependency. */
  private async _loadSDK(): Promise<typeof import("@anthropic-ai/claude-agent-sdk") | null> {
    return import("@anthropic-ai/claude-agent-sdk").catch(() => null);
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
   * Get the current status of a session.
   */
  async status(session: HarnessSession): Promise<HarnessStatus> {
    const current = this._sessions.get(session.id);
    if (!current) {
      throw new Error(`Session ${session.id} not found`);
    }

    const declined = this._declined.get(session.id);
    return {
      state: current.state,
      turnNumber: this._turnCounters.get(session.id) ?? 0,
      turnActive: current.state === "running",
      ...(declined?.size ? { declinedPermissions: [...declined.values()] } : {}),
      usage: this._usageStore.get(session.id),
      ...this._result(session.id),
    };
  }

  /**
   * Cancel a session. One that has already finished keeps its state and answer.
   */
  async cancel(session: HarnessSession): Promise<void> {
    const current = this._sessions.get(session.id);
    if (!current) throw new Error(`Session ${session.id} not found`);
    if (current.state === "completed" || current.state === "failed" || current.state === "cancelled") return;

    this._abortControllers.get(current.id)?.abort();
    this._abortControllers.delete(current.id);
    this._updateSessionState(current, "cancelled");
    session.state = "cancelled";
    this._emit(current, {
      type: "session_cancelled",
      timestamp: new Date().toISOString(),
      sessionId: current.id,
      reason: "Cancelled by user",
    });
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
    this._clearLogs();
    this._sessions.clear();
    this._abortControllers.clear();
    this._turnCounters.clear();
    this._usageStore.clear();
    this._declined.clear();
  }

  // ============================================================================
  // Internal Helpers
  // ============================================================================

  protected _forget(sessionId: string): void {
    this._sessions.delete(sessionId);
    this._abortControllers.delete(sessionId);
    this._turnCounters.delete(sessionId);
    this._usageStore.delete(sessionId);
    this._declined.delete(sessionId);
  }

  private _updateSessionState(
    session: HarnessSession,
    state: HarnessSession["state"],
  ): void {
    session.state = state;
    session.updatedAt = new Date().toISOString();
    this._sessions.set(session.id, session);
  }

  private _emit(session: HarnessSession, event: AnyHarnessEvent): void {
    this.emit("event", event);
    this.emit(`session:${session.id}`, event);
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
