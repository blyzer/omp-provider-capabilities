/**
 * OpenRouter Agent SDK wrapper.
 *
 * Wraps OpenRouter's API for multi-turn agent loops via direct HTTP.
 */

import type {
  AgentSDK,
  AgentConfig,
  AgentResult,
  AgentMessage,
  AgentTool,
} from "@omp-provider-capabilities/core";

export class OpenRouterAgentSDK implements AgentSDK {
  public provider = "openrouter";
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  isAvailable(): boolean {
    return !!this.apiKey;
  }

  async run(prompt: string, config: AgentConfig): Promise<AgentResult> {
    const history: AgentMessage[] = [...(config.history || [])];
    const maxTurns = config.maxTurns || 10;
    let toolCallCount = 0;
    let totalInputTokens = 0;
    let totalOutputTokens = 0;

    const messages: Array<{ role: string; content: string }> = [
      ...(config.history || []).map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: prompt },
    ];

    if (config.instruction) {
      messages.unshift({ role: "system", content: config.instruction });
    }

    for (let turn = 0; turn < maxTurns; turn++) {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
          "HTTP-Referer": "https://github.com/blyzer/omp-provider-capabilities",
          "X-Title": "OMP Provider Capabilities",
        },
        body: JSON.stringify({
          model: config.model || "anthropic/claude-sonnet-5.6",
          messages,
          // Includes reasoning tokens, so a small cap can leave no room for the answer.
          max_tokens: 16000,
          tools: config.tools?.map((t) => ({
            type: "function",
            function: { name: t.name, description: t.description, parameters: t.parameters },
          })),
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        return { output: "", history, toolCallCount, error: `OpenRouter API error: ${response.status} ${errorText}` };
      }

      const data = await response.json();
      if (data.usage) {
        totalInputTokens += data.usage.prompt_tokens || 0;
        totalOutputTokens += data.usage.completion_tokens || 0;
      }

      const choices = data.choices || [];
      if (choices.length === 0) break;

      const message = choices[0].message;
      if (message.tool_calls?.length) {
        toolCallCount += message.tool_calls.length;
        for (const tc of message.tool_calls) {
          messages.push({ role: "assistant", content: JSON.stringify(tc) });
          const tool = config.tools?.find((t) => t.name === tc.function?.name);
          let result = "Tool not found";
          if (tool) {
            try {
              result = await tool.execute(tc.function?.arguments ? JSON.parse(tc.function.arguments) : {});
            } catch (e) {
              result = `Tool error: ${e instanceof Error ? e.message : String(e)}`;
            }
          }
          messages.push({ role: "tool", content: result });
          history.push({ role: "tool", content: result, toolCallId: tc.id, toolName: tc.function?.name });
        }
      } else if (message.content) {
        messages.push({ role: "assistant", content: message.content });
        history.push({ role: "assistant", content: message.content });
        return {
          output: message.content, history, toolCallCount,
          usage: { inputTokens: totalInputTokens, outputTokens: totalOutputTokens, totalTokens: totalInputTokens + totalOutputTokens },
        };
      } else {
        // Repeating the same request would only spend more tokens.
        return {
          output: "", history, toolCallCount,
          error: `OpenRouter returned no content and no tool calls (finish_reason: ${choices[0].finish_reason ?? "unknown"})`,
          usage: { inputTokens: totalInputTokens, outputTokens: totalOutputTokens, totalTokens: totalInputTokens + totalOutputTokens },
        };
      }
    }

    return {
      output: "", history, toolCallCount,
      usage: { inputTokens: totalInputTokens, outputTokens: totalOutputTokens, totalTokens: totalInputTokens + totalOutputTokens },
    };
  }
}
