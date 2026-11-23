/**
 * Agent Client Protocol (ACP) client implementation.
 *
 * Implements the ACP protocol over JSON-RPC 2.0 for IDE-to-agent communication.
 * This is a protocol client, not a CLI wrapper — it provides the communication
 * layer that any ACP-compatible harness can use.
 *
 * Spec: https://agentclientprotocol.com/protocol/overview
 */

import { EventEmitter } from "node:events";
import { JsonRpcTransport, JsonRpcErrorCode } from "./jsonrpc";
import type { Readable, Writable } from "node:stream";

// ============================================================================
// ACP Types
// ============================================================================

/** ACP session state */
export enum AcpSessionState {
  /** Session created but not started */
  Created = "created",
  /** Session is running */
  Running = "running",
  /** Session is paused, awaiting input */
  Paused = "paused",
  /** Session completed successfully */
  Completed = "completed",
  /** Session failed with an error */
  Failed = "failed",
  /** Session was cancelled */
  Cancelled = "cancelled",
}

/** ACP session capabilities */
export interface AcpCapabilities {
  /** Whether the server supports sessions */
  sessions: boolean;
  /** Whether the server supports session resumption */
  resume: boolean;
  /** Whether the server supports streaming */
  streaming: boolean;
  /** Whether the server supports cancellation */
  cancellation: boolean;
  /** Whether the server supports permissions */
  permissions: boolean;
  /** Whether the server supports model selection */
  modelSelection: boolean;
  /** Whether the server supports MCP attachment */
  mcpAttachment: boolean;
  /** Whether the server supports structured artifacts */
  structuredArtifacts: boolean;
  /** Whether the server supports headless mode */
  headless: boolean;
}

/** ACP session information */
export interface AcpSession {
  /** Unique session identifier */
  sessionId: string;
  /** Current session state */
  state: AcpSessionState;
  /** Session capabilities */
  capabilities: AcpCapabilities;
}

/** ACP prompt request */
export interface AcpPromptRequest {
  /** The prompt text */
  prompt: string;
  /** Optional model to use */
  model?: string;
  /** Optional system instruction */
  system?: string;
  /** Optional session ID to resume */
  sessionId?: string;
}

/** ACP tool call event */
export interface AcpToolCall {
  /** Tool call identifier */
  toolCallId: string;
  /** Tool name */
  name: string;
  /** Tool input parameters */
  input: Record<string, unknown>;
}

/** ACP tool result */
export interface AcpToolResult {
  /** Tool call identifier */
  toolCallId: string;
  /** Tool output */
  output: string;
  /** Whether the tool call was successful */
  success: boolean;
}

/** ACP permission request */
export interface AcpPermissionRequest {
  /** Permission request identifier */
  permissionId: string;
  /** Type of permission being requested */
  type: string;
  /** Description of the permission */
  description: string;
  /** Tool call associated with this permission (if any) */
  toolCall?: AcpToolCall;
}

/** ACP permission response */
export interface AcpPermissionResponse {
  /** Permission request identifier */
  permissionId: string;
  /** Whether the permission was granted */
  granted: boolean;
}

/** ACP event types */
export type AcpEvent =
  | { type: "session_created"; session: AcpSession }
  | { type: "session_resumed"; session: AcpSession }
  | { type: "text"; text: string }
  | { type: "tool_use"; toolCall: AcpToolCall }
  | { type: "tool_result"; toolResult: AcpToolResult }
  | { type: "permission_requested"; permission: AcpPermissionRequest }
  | { type: "session_state"; state: AcpSessionState }
  | { type: "error"; error: string }
  | { type: "session_completed" }
  | { type: "session_failed"; error: string }
  | { type: "session_cancelled" };

// ============================================================================
// ACP Client
// ============================================================================

/**
 * ACP client for communicating with ACP-compatible agents.
 *
 * This client implements the ACP protocol over JSON-RPC 2.0. It handles:
 * - Session creation and resumption
 * - Prompt submission
 * - Streaming text and tool events
 * - Permission requests and responses
 * - Tool call results
 * - Cancellation
 */
export class AcpClient extends EventEmitter {
  private _transport: JsonRpcTransport;
  private _sessionId: string | null = null;
  private _state = AcpSessionState.Created;
  private _capabilities: AcpCapabilities | null = null;
  private _eventListeners: Map<string, (...args: unknown[]) => void> = new Map();

  constructor(options: {
    readStream: Readable;
    writeStream: Writable;
    requestTimeout?: number;
  }) {
    super();
    this._transport = new JsonRpcTransport({
      readStream: options.readStream,
      writeStream: options.writeStream,
      requestTimeout: options.requestTimeout,
    });

    // Set up notification handlers
    this._transport.on("notification", (notification) =>
      this._handleNotification(notification)
    );
    this._transport.on("error", (err) => this.emit("error", err));
    this._transport.on("close", () => this.emit("close"));
  }

  /** Get the current session ID */
  get sessionId(): string | null {
    return this._sessionId;
  }

  /** Get the current session state */
  get state(): AcpSessionState {
    return this._state;
  }

  /** Get the server capabilities */
  get capabilities(): AcpCapabilities | null {
    return this._capabilities;
  }

  /**
   * Initialize the connection and negotiate capabilities.
   */
  async initialize(): Promise<AcpCapabilities> {
    const result = await this._transport.request("initialize", {
      protocolVersion: "1.0",
      clientInfo: {
        name: "omp-provider-capabilities",
        version: "0.4.0",
      },
    });

    const serverResult = result as {
      capabilities: AcpCapabilities;
      serverInfo?: { name: string; version: string };
    };

    this._capabilities = serverResult.capabilities;
    this.emit("initialized", serverResult);
    return this._capabilities;
  }

  /**
   * Create a new session.
   */
  async createSession(options?: {
    model?: string;
    system?: string;
  }): Promise<AcpSession> {
    const result = await this._transport.request("session/create", {
      model: options?.model,
      system: options?.system,
    });

    const session = result as AcpSession;
    this._sessionId = session.sessionId;
    this._state = AcpSessionState.Running;

    this.emit("session_created", { session });
    return session;
  }

  /**
   * Resume an existing session.
   */
  async resumeSession(sessionId: string): Promise<AcpSession> {
    const result = await this._transport.request("session/resume", {
      sessionId,
    });

    const session = result as AcpSession;
    this._sessionId = session.sessionId;
    this._state = AcpSessionState.Running;

    this.emit("session_resumed", { session });
    return session;
  }

  /**
   * Send a prompt to the agent.
   */
  async sendPrompt(prompt: string, options?: {
    model?: string;
    system?: string;
  }): Promise<void> {
    if (!this._sessionId) {
      throw new Error("No active session. Create or resume a session first.");
    }

    await this._transport.request("session/prompt", {
      sessionId: this._sessionId,
      prompt,
      model: options?.model,
      system: options?.system,
    });
  }

  /**
   * Respond to a tool call.
   */
  async respondTool(toolCallId: string, output: string, success: boolean = true): Promise<void> {
    if (!this._sessionId) {
      throw new Error("No active session");
    }

    await this._transport.request("session/tool_result", {
      sessionId: this._sessionId,
      toolCallId,
      output,
      success,
    });
  }

  /**
   * Grant or deny a permission request.
   */
  async respondPermission(permissionId: string, granted: boolean): Promise<void> {
    if (!this._sessionId) {
      throw new Error("No active session");
    }

    await this._transport.request("session/permission", {
      sessionId: this._sessionId,
      permissionId,
      granted,
    });
  }

  /**
   * Cancel the current session.
   */
  async cancel(): Promise<void> {
    if (!this._sessionId) {
      throw new Error("No active session");
    }

    if (this._capabilities?.cancellation) {
      await this._transport.request("session/cancel", {
        sessionId: this._sessionId,
      });
    }

    this._state = AcpSessionState.Cancelled;
    this.emit("session_cancelled");
  }

  /**
   * Close the session and clean up.
   */
  async close(): Promise<void> {
    if (this._sessionId) {
      try {
        await this._transport.request("session/close", {
          sessionId: this._sessionId,
        });
      } catch {
        // Ignore errors on close
      }
      this._sessionId = null;
    }

    this._transport.close();
  }

  // ============================================================================
  // Internal Methods
  // ============================================================================

  private _handleNotification(notification: {
    method: string;
    params?: unknown;
  }): void {
    const { method, params } = notification;
    const p = params as Record<string, unknown> | undefined;

    switch (method) {
      case "session/text":
        this.emit("text", p?.text as string);
        break;

      case "session/tool_use":
        this.emit("tool_use", {
          toolCall: p as unknown as AcpToolCall,
        });
        break;

      case "session/tool_result":
        this.emit("tool_result", {
          toolResult: p as unknown as AcpToolResult,
        });
        break;

      case "session/permission":
        this.emit("permission_requested", {
          permission: p as unknown as AcpPermissionRequest,
        });
        break;

      case "session/state":
        this._state = p?.state as AcpSessionState;
        this.emit("session_state", this._state);
        break;

      case "session/error":
        this.emit("error", new Error(p?.error as string));
        break;

      case "session/completed":
        this._state = AcpSessionState.Completed;
        this.emit("session_completed");
        break;

      case "session/failed":
        this._state = AcpSessionState.Failed;
        this.emit("session_failed", p?.error as string);
        break;

      default:
        this.emit("unknown_notification", notification);
    }
  }
}
