/**
 * xAI Agent SDK wrapper.
 *
 * Wraps @xai-official/sdk (experimental, pre-1.0) for Grok.
 * Provides responses API with server-hosted tools (web search, X search,
 * code execution, document retrieval).
 */

import type {
  AgentSDK,
  AgentConfig,
  AgentResult,
  AgentMessage,
} from "@omp-provider-capabilities/core";

/**
 * xAI Agent SDK implementation.
 *
 * Uses @xai-official/sdk's responses.create() for agent loops with server tools.
 */
export class xAIAgentSDK implements AgentSDK {
  public provider = "xai";
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  isAvailable(): boolean {
    return !!this.apiKey;
  }

  async run(prompt: string, config: AgentConfig): Promise<AgentResult> {
    const history: AgentMessage[] = [...(config.history || [])];
    let toolCallCount = 0;
    let output = "";

    try {
      // Try the xAI SDK first
      // @ts-ignore - optional peer dependency
      const { default: xai } = await import("@xai-official/sdk").catch(() => null);
      if (!xai) throw new Error("SDK not installed");
      const client = new xai({ apiKey: this.apiKey });

      const input = config.history
        ? [...config.history.map((m) => ({ role: m.role, content: m.content })), { role: "user", content: prompt }]
        : prompt;

      const response = await client.responses.create({
        model: config.model || "grok-4.6",
        input,
        stream: false,
        ...(config.tools && config.tools.length > 0 && {
          tools: config.tools.map((t) => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.parameters } })),
        }),
      });

      output = response.output?.[0]?.content?.[0]?.text || "";
      history.push({ role: "assistant", content: output });

      return {
        output,
        history,
        toolCallCount,
        usage: response.usage ? {
          inputTokens: response.usage.input_tokens || 0,
          outputTokens: response.usage.output_tokens || 0,
          totalTokens: response.usage.total_tokens || 0,
        } : undefined,
      };
    } catch {
      // Fall back to direct HTTP
      return await this.runViaDirectHTTP(prompt, config, history);
    }
  }

  private async runViaDirectHTTP(
    prompt: string,
    config: AgentConfig,
    history: AgentMessage[],
  ): Promise<AgentResult> {
    const maxTurns = config.maxTurns || 10;
    let toolCallCount = 0;
    let totalInputTokens = 0;
    let totalOutputTokens = 0;
    let output = "";

    const messages: Array<{ role: string; content: string }> = [
      ...(config.instruction ? [{ role: "system", content: config.instruction }] : []),
      ...(config.history || []).map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: prompt },
    ];

    for (let turn = 0; turn < maxTurns; turn++) {
      const body: Record<string, unknown> = {
        model: config.model || "grok-4.6",
        messages,
      };

      if (config.tools && config.tools.length > 0) {
        body.tools = config.tools.map((t) => ({
          type: "function",
          function: {
            name: t.name,
            description: t.description,
            parameters: t.parameters,
          },
        }));
      }

      const response = await fetch("https://api.x.ai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorText = await response.text();
        return {
          output: "",
          history,
          toolCallCount,
          error: `xAI API error: ${response.status} ${errorText}`,
        };
      }

      const data = await response.json();
      const choice = data.choices?.[0];
      if (!choice) break;

      if (data.usage) {
        totalInputTokens += data.usage.prompt_tokens || 0;
        totalOutputTokens += data.usage.completion_tokens || 0;
      }

      const message = choice.message;
      messages.push({ role: message.role, content: message.content || "" });
      history.push({ role: message.role, content: message.content || "" });

      if (message.tool_calls && message.tool_calls.length > 0) {
        toolCallCount += message.tool_calls.length;
        for (const toolCall of message.tool_calls) {
          const args = JSON.parse(toolCall.function?.arguments || "{}");
          const tool = config.tools?.find((t) => t.name === toolCall.function?.name);
          let result = "Tool not found";
          if (tool) {
            try {
              result = await tool.execute(args);
            } catch (e) {
              result = `Tool error: ${e instanceof Error ? e.message : String(e)}`;
            }
          }
          messages.push({ role: "tool", content: result });
          history.push({ role: "tool", content: result, toolCallId: toolCall.id, toolName: toolCall.function?.name });
        }
      } else {
        output = message.content || "";
        break;
      }
    }

    return {
      output,
      history,
      toolCallCount,
      usage: {
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        totalTokens: totalInputTokens + totalOutputTokens,
      },
    };
  }
}
