/** Google agent: a multi-turn tool-calling loop over the Gemini API. */

import type {
  AgentSDK,
  AgentConfig,
  AgentResult,
  AgentMessage,
} from "@omp-provider-capabilities/core";
import { nativeMessage, readAgentResponse, runAgentLoop, safeToolArguments } from "@omp-provider-capabilities/core";

export class GoogleAgentSDK implements AgentSDK {
  public provider = "google";
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  isAvailable(): boolean {
    return !!this.apiKey;
  }

  run(prompt: string, config: AgentConfig): Promise<AgentResult> {
    return runAgentLoop(prompt, config, {
      provider: this.provider,
      label: "Google",
      send: async (history) => {
        const system = [config.instruction, ...history.filter((m) => m.role === "system").map((m) => m.content)]
          .filter(Boolean)
          .join("\n\n");
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${config.model || "gemini-flash-latest"}:generateContent`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": this.apiKey },
            body: JSON.stringify({
              ...(system && { systemInstruction: { parts: [{ text: system }] } }),
              contents: this.toContents(history),
              ...(config.tools?.length && {
                tools: [
                  {
                    functionDeclarations: config.tools.map((t) => ({
                      name: t.name,
                      description: t.description,
                      parametersJsonSchema: t.parameters,
                    })),
                  },
                ],
              }),
            }),
          },
        );
        const data = await readAgentResponse(response, "Google");
        const candidate = data.candidates?.[0];
        const parts: any[] = candidate?.content?.parts ?? [];
        const usage = data.usageMetadata;
        return {
          text: parts.map((part) => (part.thought ? "" : (part.text ?? ""))).join(""),
          toolCalls: parts
            .filter((part) => part.functionCall)
            .map((part, index) => ({
              id: part.functionCall.id ?? `call_${history.length}_${index}`,
              name: part.functionCall.name,
              arguments: JSON.stringify(part.functionCall.args ?? {}),
            })),
          // Parts carry thought signatures that have to come back unchanged.
          native: { role: "model", parts },
          stopReason: candidate?.finishReason,
          truncated: candidate?.finishReason === "MAX_TOKENS",
          invalid: !["STOP", "MAX_TOKENS", "FINISH_REASON_UNSPECIFIED", undefined].includes(candidate?.finishReason),
          refusal: data.promptFeedback?.blockReason,
          usage: {
            inputTokens: usage?.promptTokenCount ?? 0,
            outputTokens: (usage?.candidatesTokenCount ?? 0) + (usage?.thoughtsTokenCount ?? 0),
          },
        };
      },
    });
  }

  /** The history as Gemini contents. The results of one turn go back together in one content. */
  private toContents(history: AgentMessage[]): Array<Record<string, unknown>> {
    const contents: Array<Record<string, unknown>> = [];
    // Calls that Gemini itself gave an id. The matching response has to repeat it.
    const nativeIds = new Set<string>();
    let results: Array<Record<string, unknown>> | undefined;
    for (const message of history) {
      if (message.role === "system") continue;
      if (message.role === "tool") {
        if (!results) {
          results = [];
          contents.push({ role: "user", parts: results });
        }
        results.push({
          functionResponse: {
            ...(nativeIds.has(message.toolCallId ?? "") && { id: message.toolCallId }),
            name: message.toolName,
            response: { [message.isError ? "error" : "output"]: message.content },
          },
        });
        continue;
      }
      results = undefined;
      const native = nativeMessage(message, this.provider);
      if (native) {
        for (const part of native.parts) if (part.functionCall?.id) nativeIds.add(part.functionCall.id);
        contents.push(native);
        continue;
      }
      contents.push({
        role: message.role === "assistant" ? "model" : "user",
        parts: [
          ...(message.content || !message.toolCalls?.length ? [{ text: message.content }] : []),
          ...(message.toolCalls ?? []).map((call, index) => ({
            functionCall: { name: call.name, args: safeToolArguments(call) },
            // Gemini rejects a call without a signature. This documented value stands in
            // for calls that another provider made.
            ...(index === 0 && { thoughtSignature: "skip_thought_signature_validator" }),
          })),
        ],
      });
    }
    return contents;
  }
}
