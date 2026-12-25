/**
 * Agent Client Protocol (ACP) v1 client over stdio.
 *
 * The client starts a session, sends one prompt at a time and reports what the
 * agent streams back. It offers the agent no file system or terminal access:
 * the agents this package drives use their own.
 *
 * Spec: https://agentclientprotocol.com/protocol/v1/overview
 */

import { EventEmitter } from "node:events";
import type { Readable, Writable } from "node:stream";
import { JsonRpcErrorCode, JsonRpcTransport } from "./jsonrpc";

/** The ACP version this client speaks. */
export const ACP_PROTOCOL_VERSION = 1;

/** Error code an agent answers with when the user has not signed in. */
export const ACP_AUTH_REQUIRED = -32000;

/** What the agent said it supports in its `initialize` answer. */
export interface AcpCapabilities {
  loadSession?: boolean;
  promptCapabilities?: Record<string, unknown>;
  mcpCapabilities?: Record<string, unknown>;
  sessionCapabilities?: Record<string, unknown>;
  [key: string]: unknown;
}

/** An option the user can pick when the agent asks for permission. */
export interface AcpPermissionOption {
  optionId: string;
  name: string;
  kind: "allow_once" | "allow_always" | "reject_once" | "reject_always";
}

/** Emitted as `permission_requested`; answer it with `respondPermission()`. */
export interface AcpPermissionRequest {
  permissionId: string;
  title: string;
  toolCallId?: string;
  input?: Record<string, unknown>;
  options: AcpPermissionOption[];
}

/** Emitted as `tool_use`. */
export interface AcpToolCall {
  toolCallId: string;
  name: string;
  input: Record<string, unknown>;
}

/** Emitted as `tool_result`. */
export interface AcpToolResult {
  toolCallId: string;
  name: string;
  success: boolean;
}

export interface AcpSession {
  sessionId: string;
}

export type AcpStopReason = "end_turn" | "max_tokens" | "max_turn_requests" | "refusal" | "cancelled";

/** How a prompt ended. Some agents also report the tokens it used. */
export interface AcpPromptResult {
  stopReason: AcpStopReason;
  usage?: { inputTokens?: number; outputTokens?: number; cachedReadTokens?: number; cachedWriteTokens?: number };
}

interface ModelChoice {
  value: string;
  name: string;
}

const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

/**
 * Events: `text` (text, messageId), `tool_use` ({ toolCall }), `tool_result`
 * ({ toolResult }), `permission_requested` ({ permission }), `error`, `close`.
 */
export class AcpClient extends EventEmitter {
  private _transport: JsonRpcTransport;
  private _sessionId: string | null = null;
  private _capabilities: AcpCapabilities | null = null;
  private _permissions = new Map<string, { rpcId: number | string; options: AcpPermissionOption[] }>();
  private _tools = new Map<string, string>();

  constructor(options: { readStream: Readable; writeStream: Writable; requestTimeout?: number }) {
    super();
    this._transport = new JsonRpcTransport(options);
    this._transport.on("notification", ({ method, params }) => {
      if (method === "session/update") this._onUpdate(record(params));
    });
    this._transport.on("request", (request) => this._onRequest(request));
    this._transport.on("error", (error) => {
      if (this.listenerCount("error") > 0) this.emit("error", error);
    });
    this._transport.on("close", () => this.emit("close"));
  }

  /** The agent's id for the current session. */
  get sessionId(): string | null {
    return this._sessionId;
  }

  /** What the agent supports, once `initialize()` has finished. */
  get capabilities(): AcpCapabilities | null {
    return this._capabilities;
  }

  async initialize(): Promise<AcpCapabilities> {
    const result = record(
      await this._transport.request("initialize", {
        protocolVersion: ACP_PROTOCOL_VERSION,
        clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false },
        clientInfo: { name: "omp-provider-capabilities", version: "0.4.0" },
      }),
    );
    if (result.protocolVersion !== ACP_PROTOCOL_VERSION) {
      throw new Error(`The agent speaks ACP version ${String(result.protocolVersion)}; this client needs version ${ACP_PROTOCOL_VERSION}`);
    }
    this._capabilities = record(result.agentCapabilities);
    return this._capabilities;
  }

  /** Start a session in `cwd` (an absolute path). */
  async createSession(options: { cwd: string; model?: string }): Promise<AcpSession> {
    const result = record(await this._transport.request("session/new", { cwd: options.cwd, mcpServers: [] }));
    if (typeof result.sessionId !== "string") throw new Error("The agent did not return a session id");
    this._sessionId = result.sessionId;
    if (options.model) await this._selectModel(result, options.model);
    return { sessionId: this._sessionId };
  }

  /** Reopen a session the agent has saved. */
  async resumeSession(sessionId: string, options: { cwd: string }): Promise<AcpSession> {
    const params = { sessionId, cwd: options.cwd, mcpServers: [] };
    if (this._capabilities?.sessionCapabilities?.resume) await this._transport.request("session/resume", params);
    else if (this._capabilities?.loadSession) await this._transport.request("session/load", params);
    else throw new Error("The agent cannot resume sessions");
    this._sessionId = sessionId;
    return { sessionId };
  }

  /** Send a prompt and wait, for as long as it takes, until the agent ends the turn. */
  async sendPrompt(prompt: string): Promise<AcpPromptResult> {
    const params = { sessionId: this._session(), prompt: [{ type: "text", text: prompt }] };
    return (await this._transport.request("session/prompt", params, 0)) as AcpPromptResult;
  }

  /** Answer a permission request. Unknown or already answered ids are an error. */
  async respondPermission(permissionId: string, granted: boolean): Promise<void> {
    this._session();
    const pending = this._permissions.get(permissionId);
    if (!pending) throw new Error(`No pending permission request ${permissionId}`);
    this._permissions.delete(permissionId);
    const kinds = granted ? ["allow_once", "allow_always"] : ["reject_once", "reject_always"];
    const option = kinds.map((kind) => pending.options.find((o) => o.kind === kind)).find(Boolean);
    this._transport.respond(pending.rpcId, {
      outcome: option ? { outcome: "selected", optionId: option.optionId } : { outcome: "cancelled" },
    });
  }

  /** Ask the agent to stop the current turn. `sendPrompt()` then ends as `cancelled`. */
  async cancel(): Promise<void> {
    this._transport.notify("session/cancel", { sessionId: this._session() });
    for (const { rpcId } of this._permissions.values()) {
      this._transport.respond(rpcId, { outcome: { outcome: "cancelled" } });
    }
    this._permissions.clear();
  }

  /** Close the connection. Prompts still waiting are rejected. */
  async close(): Promise<void> {
    this._sessionId = null;
    this._transport.close();
  }

  private _session(): string {
    if (!this._sessionId) throw new Error("No active session. Create or resume a session first.");
    return this._sessionId;
  }

  /** Agents list their models either as a config option or in the older `models` field. */
  private async _selectModel(session: Record<string, unknown>, model: string): Promise<void> {
    const options = Array.isArray(session.configOptions) ? session.configOptions.map(record) : [];
    const option = options.find((o) => o.category === "model") ?? options.find((o) => o.id === "model");
    const available = record(session.models).availableModels;
    const choices: ModelChoice[] = option
      ? (Array.isArray(option.options) ? option.options.map(record) : [])
          .flatMap((o) => (Array.isArray(o.options) ? o.options.map(record) : [o]))
          .map((o) => ({ value: String(o.value), name: String(o.name) }))
      : (Array.isArray(available) ? available.map(record) : []).map((o) => ({ value: String(o.modelId), name: String(o.name) }));
    if (choices.length === 0) throw new Error(`The agent does not let clients choose a model, so "${model}" cannot be used`);

    const exact = choices.find((c) => c.value === model) ?? choices.find((c) => c.name === model);
    const suffix = choices.filter((c) => c.value.endsWith(`/${model}`));
    const choice = exact ?? (suffix.length === 1 ? suffix[0] : undefined);
    if (!choice) {
      const some = choices.slice(0, 10).map((c) => c.value).join(", ");
      throw new Error(`The agent has no model "${model}". Available: ${some}${choices.length > 10 ? ", …" : ""}`);
    }
    const sessionId = this._session();
    if (option) await this._transport.request("session/set_config_option", { sessionId, configId: option.id, value: choice.value });
    else await this._transport.request("session/set_model", { sessionId, modelId: choice.value });
  }

  private _onUpdate(params: Record<string, unknown>): void {
    if (params.sessionId !== this._sessionId) return;
    const update = record(params.update);
    const toolCallId = String(update.toolCallId);
    switch (update.sessionUpdate) {
      case "agent_message_chunk": {
        const content = record(update.content);
        if (content.type === "text" && typeof content.text === "string") this.emit("text", content.text, update.messageId ?? undefined);
        break;
      }
      case "tool_call": {
        const name = String(update.name ?? update.title ?? update.kind ?? "unknown");
        this._tools.set(toolCallId, name);
        this.emit("tool_use", { toolCall: { toolCallId, name, input: record(update.rawInput) } });
        this._onToolStatus(toolCallId, update.status);
        break;
      }
      case "tool_call_update":
        this._onToolStatus(toolCallId, update.status);
        break;
    }
  }

  private _onToolStatus(toolCallId: string, status: unknown): void {
    const name = this._tools.get(toolCallId);
    if (name === undefined || (status !== "completed" && status !== "failed")) return;
    this._tools.delete(toolCallId);
    this.emit("tool_result", { toolResult: { toolCallId, name, success: status === "completed" } });
  }

  private _onRequest({ id, method, params }: { id: number | string; method: string; params?: unknown }): void {
    if (method !== "session/request_permission") {
      this._transport.error(id, { code: JsonRpcErrorCode.MethodNotFound, message: `Method not found: ${method}` });
      return;
    }
    const request = record(params);
    const toolCall = record(request.toolCall);
    const permission: AcpPermissionRequest = {
      permissionId: String(id),
      title: String(toolCall.title ?? toolCall.name ?? this._tools.get(String(toolCall.toolCallId)) ?? "Permission request"),
      toolCallId: toolCall.toolCallId === undefined ? undefined : String(toolCall.toolCallId),
      input: record(toolCall.rawInput),
      options: Array.isArray(request.options) ? (request.options as AcpPermissionOption[]) : [],
    };
    this._permissions.set(permission.permissionId, { rpcId: id, options: permission.options });
    if (!this.emit("permission_requested", { permission })) {
      // Nobody is listening, and an unanswered request would block the agent forever.
      void this.respondPermission(permission.permissionId, false).catch(() => {});
    }
  }
}
