/**
 * Tool-calling loop shared by the direct HTTP agents.
 *
 * The history is the only record of the conversation. Each turn converts all of
 * it to the provider's format, so a returned history can be passed back in
 * `config.history` to continue, with this provider or another one.
 */

import type { AgentConfig, AgentMessage, AgentResult, AgentTool, AgentToolCall } from "./agent-sdk.js";

/** One model response, in neutral form. */
export interface AgentTurn {
  text: string;
  toolCalls: AgentToolCall[];
  /** The provider's own message, kept so reasoning and signatures are sent back unchanged. */
  native?: unknown;
  /** Why the model stopped, in the provider's words. */
  stopReason?: string;
  /** The output limit was reached, so tool arguments may be incomplete. */
  truncated?: boolean;
  /** The model declined to answer. */
  refusal?: string;
  /** The provider marked the response as unusable. */
  invalid?: boolean;
  usage?: { inputTokens: number; outputTokens: number };
}

export interface AgentLoopOptions {
  /** Provider id, recorded with native messages. */
  provider: string;
  /** Provider name for error messages. */
  label: string;
  /** Set when the provider accepts only some call ids. Calls made by other providers get new ones. */
  callIds?: { valid: RegExp; create(index: number): string };
  /** Send the conversation, which ends with a user or tool message, and return the next turn. */
  send(history: AgentMessage[]): Promise<AgentTurn>;
}

/** The provider's own form of a message, if this provider produced it. */
export function nativeMessage(message: AgentMessage, provider: string): any {
  return message.native?.provider === provider ? message.native.message : undefined;
}

/** Arguments of a tool call as an object. Throws when they are not one. */
function parseToolArguments(call: AgentToolCall): Record<string, unknown> {
  const input: unknown = JSON.parse(call.arguments || "{}");
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new Error("arguments must be a JSON object");
  }
  return input as Record<string, unknown>;
}

/** Arguments for replaying a call as an object. A malformed call already has an error result. */
export function safeToolArguments(call: AgentToolCall): Record<string, unknown> {
  try {
    return parseToolArguments(call);
  } catch {
    return {};
  }
}

/** Run one tool call. Failures become a result the model can react to. */
async function runTool(call: AgentToolCall, tools: AgentTool[] = []): Promise<AgentMessage> {
  const result = (content: string, isError = false): AgentMessage => ({
    role: "tool",
    content,
    toolCallId: call.id,
    toolName: call.name,
    ...(isError && { isError }),
  });
  const tool = tools.find((t) => t.name === call.name);
  if (!tool) return result(`Tool not found: ${call.name}`, true);
  try {
    return result(await tool.execute(parseToolArguments(call)));
  } catch (error) {
    return result(`Tool error: ${error instanceof Error ? error.message : String(error)}`, true);
  }
}

/**
 * Providers reject a tool result without its call, and a call without its
 * result. Histories from older versions or other tools can contain both.
 */
export function pairToolMessages(history: AgentMessage[]): AgentMessage[] {
  const paired: AgentMessage[] = [];
  for (let i = 0; i < history.length; i++) {
    const message = history[i];
    if (message.role === "tool") {
      // Results that belong to a call are consumed below.
      const name = message.toolName ? ` ${message.toolName}` : "";
      paired.push({ role: "user", content: `Result of tool${name}: ${message.content}` });
      continue;
    }
    if (message.role === "assistant" && !message.content.trim() && !message.toolCalls?.length && !message.native) {
      continue; // Older versions saved tool-calling turns this way, and some providers reject empty messages.
    }
    paired.push(message);
    if (!message.toolCalls?.length) continue;
    // A provider can repeat an id within one message, so results are matched in order.
    const results = new Map<string | undefined, AgentMessage[]>();
    while (history[i + 1]?.role === "tool" && message.toolCalls.some((c) => c.id === history[i + 1].toolCallId)) {
      i++;
      const { toolCallId } = history[i];
      results.set(toolCallId, [...(results.get(toolCallId) ?? []), history[i]]);
    }
    for (const call of message.toolCalls) {
      paired.push(
        results.get(call.id)?.shift() ?? {
          role: "tool",
          content: "This tool was not run.",
          toolCallId: call.id,
          toolName: call.name,
          isError: true,
        },
      );
    }
  }
  return paired;
}

/** Give calls from other providers an id that this one accepts. Results directly follow their call. */
function adaptCallIds(history: AgentMessage[], options: AgentLoopOptions): AgentMessage[] {
  const { callIds, provider } = options;
  if (!callIds) return history;
  const used = new Set<string>();
  let created = 0;
  /** New ids by old id, in the order of the calls. */
  let renamed = new Map<string, string[]>();
  return history.map((message) => {
    if (message.role === "tool") {
      return { ...message, toolCallId: renamed.get(message.toolCallId ?? "")?.shift() ?? message.toolCallId };
    }
    renamed = new Map();
    if (!message.toolCalls?.length) return message;
    const isNative = nativeMessage(message, provider) !== undefined;
    const toolCalls = message.toolCalls.map((call) => {
      const keep = isNative || (callIds.valid.test(call.id) && !used.has(call.id));
      const id = keep ? call.id : callIds.create(created++);
      renamed.set(call.id, [...(renamed.get(call.id) ?? []), id]);
      used.add(id);
      return { ...call, id };
    });
    return { ...message, toolCalls };
  });
}

/** Run the agent until the model answers without calling a tool. */
export async function runAgentLoop(
  prompt: string,
  config: AgentConfig,
  options: AgentLoopOptions,
): Promise<AgentResult> {
  const history: AgentMessage[] = [...(config.history ?? []), { role: "user", content: prompt }];
  const maxTurns = config.maxTurns || 10;
  const usage = { inputTokens: 0, outputTokens: 0, totalTokens: 0 };
  let toolCallCount = 0;
  const finish = (output: string, error?: string): AgentResult => ({
    output,
    history,
    toolCallCount,
    usage,
    ...(error && { error }),
  });

  for (let turn = 0; turn < maxTurns; turn++) {
    let reply: AgentTurn;
    try {
      reply = await options.send(adaptCallIds(pairToolMessages(history), options));
    } catch (error) {
      return finish("", error instanceof Error ? error.message : String(error));
    }
    usage.inputTokens += reply.usage?.inputTokens ?? 0;
    usage.outputTokens += reply.usage?.outputTokens ?? 0;
    usage.totalTokens = usage.inputTokens + usage.outputTokens;

    if (reply.refusal !== undefined) {
      return finish("", `${options.label} refused the request${reply.refusal ? `: ${reply.refusal}` : ""}`);
    }
    if (reply.invalid) {
      return finish(reply.text, `${options.label} returned an unusable response (${reply.stopReason})`);
    }
    if (reply.toolCalls.length > 0 && reply.truncated) {
      return finish(reply.text, `${options.label} reached its output limit in the middle of a tool call`);
    }
    if (reply.toolCalls.length === 0 && !reply.text.trim()) {
      // Repeating the same request would only spend more tokens.
      const reason = `finish_reason: ${reply.stopReason ?? "unknown"}`;
      return finish("", `${options.label} returned no content and no tool calls (${reason})`);
    }

    history.push({
      role: "assistant",
      content: reply.text,
      ...(reply.toolCalls.length > 0 && { toolCalls: reply.toolCalls }),
      ...(reply.native !== undefined && { native: { provider: options.provider, message: reply.native } }),
    });
    if (reply.toolCalls.length === 0) {
      return finish(reply.text, reply.truncated ? `${options.label} reached its output limit, so the answer is incomplete` : undefined);
    }

    for (const call of reply.toolCalls) {
      toolCallCount++;
      history.push(await runTool(call, config.tools));
    }
  }
  return finish("", `${options.label} did not finish within ${maxTurns} turns`);
}

/** Read a JSON response, or throw an error that names the provider and status. */
export async function readAgentResponse(response: Response, label: string): Promise<any> {
  if (!response.ok) throw new Error(`${label} API error: ${response.status} ${await response.text()}`);
  return response.json();
}

export interface ChatCompletionsOptions {
  provider: string;
  label: string;
  url: string;
  headers: Record<string, string>;
  /** Used when the config names no model. */
  defaultModel: string;
  /** Extra request fields, such as an output cap. They can depend on the conversation. */
  body?: Record<string, unknown> | ((history: AgentMessage[]) => Record<string, unknown>);
  callIds?: AgentLoopOptions["callIds"];
  /** False for endpoints that define no reasoning field in requests. */
  replayReasoning?: boolean;
}

/**
 * Response fields to send back with the assistant message, under the same name. Several
 * providers reject the next request, or lose the thread, without them.
 */
const REASONING_FIELDS = ["reasoning_content", "reasoning", "reasoning_details"];

function toChatMessage(message: AgentMessage, provider: string): Record<string, unknown> {
  if (message.role === "tool") {
    return { role: "tool", tool_call_id: message.toolCallId, content: message.content || "(no output)" };
  }
  const native = nativeMessage(message, provider);
  if (native) return native;
  if (!message.toolCalls?.length) return { role: message.role, content: message.content };
  return {
    role: "assistant",
    content: message.content,
    tool_calls: message.toolCalls.map((call) => ({
      id: call.id,
      type: "function",
      function: { name: call.name, arguments: call.arguments },
    })),
  };
}

/** Finish reasons of a response that failed or was filtered, whatever text it contains. */
const FAILED = new Set(["error", "aborted", "content_filter", "insufficient_system_resource"]);
/** `model_length` is Mistral's name for a full context window. */
const TRUNCATED = new Set(["length", "model_length"]);

function chatText(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content.map((part) => (part?.type === "text" ? part.text : "")).join("");
}

/** Run the loop over a Chat Completions endpoint. */
export function runChatCompletionsAgent(
  prompt: string,
  config: AgentConfig,
  options: ChatCompletionsOptions,
): Promise<AgentResult> {
  let generatedIds = 0;
  return runAgentLoop(prompt, config, {
    provider: options.provider,
    label: options.label,
    callIds: options.callIds,
    async send(history) {
      const response = await fetch(options.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...options.headers },
        body: JSON.stringify({
          model: config.model || options.defaultModel,
          messages: [
            ...(config.instruction ? [{ role: "system", content: config.instruction }] : []),
            ...history.map((message) => toChatMessage(message, options.provider)),
          ],
          ...(typeof options.body === "function" ? options.body(history) : options.body),
          ...(config.tools?.length && {
            tools: config.tools.map((t) => ({
              type: "function",
              function: { name: t.name, description: t.description, parameters: t.parameters },
            })),
          }),
        }),
      });
      const data = await readAgentResponse(response, options.label);
      const choice = (data.choices ?? data.result?.choices)?.[0];
      // OpenRouter reports errors during generation in a 200 response. Cloudflare has its own envelope.
      const failure = data.error ?? choice?.error ?? (data.success === false ? (data.errors?.[0] ?? data) : undefined);
      if (failure) {
        const detail = failure.message ?? JSON.stringify(failure);
        throw new Error(`${options.label} API error: ${[failure.code, detail].filter(Boolean).join(" ")}`);
      }
      const message = choice?.message ?? {};
      const calls: any[] = (message.tool_calls ?? []).map((call: any) => ({
        ...call,
        type: "function",
        id: call.id || `call_${history.length}_${generatedIds++}`,
        function: {
          name: call.function?.name ?? "",
          arguments: toArguments(call.function?.arguments),
        },
      }));

      const native: Record<string, unknown> = { role: "assistant", content: message.content ?? "" };
      if (calls.length > 0) native.tool_calls = calls;
      for (const field of options.replayReasoning === false ? [] : REASONING_FIELDS) {
        if (message[field] !== undefined && message[field] !== null) native[field] = message[field];
      }

      const usage = data.usage ?? data.result?.usage;
      return {
        text: chatText(message.content),
        toolCalls: calls.map((call) => ({
          id: call.id,
          name: call.function.name,
          arguments: call.function.arguments,
        })),
        native,
        stopReason: choice?.finish_reason,
        truncated: TRUNCATED.has(choice?.finish_reason),
        invalid: FAILED.has(choice?.finish_reason),
        refusal: message.refusal || undefined,
        usage: { inputTokens: usage?.prompt_tokens ?? 0, outputTokens: usage?.completion_tokens ?? 0 },
      };
    },
  });
}

/** Some servers return the arguments as an object instead of a JSON string. */
function toArguments(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value ?? {});
}
