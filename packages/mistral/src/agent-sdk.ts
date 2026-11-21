/**
 * Mistral Agent SDK wrapper.
 *
 * Wraps @mistralai/mistralai's Beta.Agents API.
 * Provides agents with built-in connectors (web_search, code_execution,
 * image_gen, MCP), handoffs, and persistent memory.
 */

import type {
  AgentSDK,
  AgentConfig,
  AgentResult,
  AgentMessage,
  AgentTool,
} from "@omp-provider-capabilities/core";

/** Map our tool names to Mistral connector types */
const CONNECTOR_MAP: Record<string, string> = {
  web_search: "web_search",
  code_execution: "code_execution",
  image_gen: "image_gen",
  mcp: "mcp",
};

/**
 * Mistral Agent SDK implementation.
 */
export class MistralAgentSDK implements AgentSDK {
  public provider = "mistral";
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
      // Try the Mistral SDK first
      // @ts-ignore - optional peer dependency
      const { MistralClient } = await import("@mistralai/mistralai").catch(() => null);
      if (!MistralClient) throw new Error("SDK not installed");
      const client = new MistralClient(this.apiKey);

      // Build connectors from tools
      const connectors = config.tools?.map((t) => ({
        type: CONNECTOR_MAP[t.name] || "mcp",
      })).filter(Boolean);

      const messages: Array<{ role: string; content: string }> = [
        ...(config.instruction ? [{ role: "system", content: config.instruction }] : []),
        ...(config.history || []).map((m) => ({ role: m.role, content: m.content })),
        { role: "user", content: prompt },
      ];

      const response = await client.chat({
        model: config.model || "mistral-large-latest",
        messages,
        ...(connectors && connectors.length > 0 && { connectors }),
      });

      output = response.choices?.[0]?.message?.content || "";
      history.push({ role: "assistant", content: output });

      return {
        output,
        history,
        toolCallCount,
        usage: response.usage ? {
          inputTokens: response.usage.prompt_tokens || 0,
          outputTokens: response.usage.completion_tokens || 0,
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
        model: config.model || "mistral-large-latest",
        messages,
      };

      if (config.tools && config.tools.length > 0) {
        body.tools = config.tools.map((t) => ({
          type: CONNECTOR_MAP[t.name] || "function",
          ...(CONNECTOR_MAP[t.name] ? {} : {
            function: {
              name: t.name,
              description: t.description,
              parameters: t.parameters,
            },
          }),
        }));
      }

      const response = await fetch("https://api.mistral.ai/v1/chat/completions", {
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
          error: `Mistral API error: ${response.status} ${errorText}`,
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
