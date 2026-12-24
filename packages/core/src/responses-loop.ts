/** The tool-calling loop over an OpenAI-style Responses endpoint. */

import { nativeMessage, readAgentResponse, runAgentLoop } from "./agent-loop.js";
import type { AgentConfig, AgentMessage, AgentResult } from "./agent-sdk.js";

export interface ResponsesAgentOptions {
  provider: string;
  label: string;
  url: string;
  headers: Record<string, string>;
  /** Used when the config names no model. */
  defaultModel: string;
  /** Extra request fields. */
  body?: Record<string, unknown>;
  /** Extra fields for each function tool. */
  tool?: Record<string, unknown>;
}

function toInputItems(message: AgentMessage, provider: string): unknown[] {
  if (message.role === "tool") {
    return [{ type: "function_call_output", call_id: message.toolCallId, output: message.content }];
  }
  // Reasoning items have to come back unchanged, in order, with the calls they led to.
  const native = nativeMessage(message, provider);
  if (native) return native;
  return [
    ...(message.content || !message.toolCalls?.length ? [{ role: message.role, content: message.content }] : []),
    ...(message.toolCalls ?? []).map((call) => ({
      type: "function_call",
      call_id: call.id,
      name: call.name,
      arguments: call.arguments,
    })),
  ];
}

function messageText(items: any[], type: string, field: string): string {
  return items
    .flatMap((item) => item.content ?? [])
    .map((part) => (part.type === type ? part[field] : ""))
    .join("");
}

/** Run the loop statelessly: the provider stores nothing and the whole conversation is sent each turn. */
export function runResponsesAgent(
  prompt: string,
  config: AgentConfig,
  options: ResponsesAgentOptions,
): Promise<AgentResult> {
  return runAgentLoop(prompt, config, {
    provider: options.provider,
    label: options.label,
    async send(history) {
      const response = await fetch(options.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...options.headers },
        body: JSON.stringify({
          model: config.model || options.defaultModel,
          input: [
            ...(config.instruction ? [{ role: "system", content: config.instruction }] : []),
            ...history.flatMap((message) => toInputItems(message, options.provider)),
          ],
          store: false,
          ...options.body,
          ...(config.tools?.length && {
            tools: config.tools.map((t) => ({
              type: "function",
              name: t.name,
              description: t.description,
              parameters: t.parameters,
              ...options.tool,
            })),
          }),
        }),
      });
      const data = await readAgentResponse(response, options.label);
      const output: any[] = data.output ?? [];
      const messages = output.filter((item) => item.type === "message");
      // Progress notes are not part of the answer.
      const answer = messages.filter((item) => item.phase !== "commentary");
      const failed =
        data.status === "failed" || data.status === "cancelled" || data.incomplete_details?.reason === "content_filter";
      return {
        text: messageText(answer.length > 0 ? answer : messages, "output_text", "text"),
        toolCalls: output
          .filter((item) => item.type === "function_call")
          .map((item) => ({ id: item.call_id, name: item.name, arguments: item.arguments || "{}" })),
        native: output,
        stopReason: data.error?.message ?? data.incomplete_details?.reason ?? data.status,
        truncated: data.status === "incomplete",
        invalid: failed,
        refusal: messageText(messages, "refusal", "refusal") || undefined,
        usage: { inputTokens: data.usage?.input_tokens ?? 0, outputTokens: data.usage?.output_tokens ?? 0 },
      };
    },
  });
}
