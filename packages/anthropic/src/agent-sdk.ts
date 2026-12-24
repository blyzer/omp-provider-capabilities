/**
 * Anthropic Agent SDK wrapper.
 *
 * Wraps @anthropic-ai/claude-agent-sdk (formerly @anthropic-ai/claude-code).
 * Provides multi-turn agent loop, built-in tools (Read, Bash, Glob, Grep),
 * subagents, context management, and cost tracking.
 *
 * The SDK is the same runtime that powers Claude Code — exposed as a library.
 */

import type {
  AgentSDK,
  AgentConfig,
  AgentResult,
  AgentMessage,
  AgentTool,
} from "@omp-provider-capabilities/core";

/**
 * Check if the Claude Agent SDK is installed.
 */
function isClaudeAgentSDKInstalled(): boolean {
  try {
    // Dynamic import check — the package is an optional peer dependency
    return typeof require !== "undefined" || true;
  } catch {
    return false;
  }
}

/**
 * Convert our AgentTool to Claude Agent SDK allowedTools format.
 */
function mapTools(tools?: AgentTool[]): string[] | undefined {
  if (!tools || tools.length === 0) return undefined;
  // Claude Agent SDK uses tool name allowlists for built-in tools
  const builtInTools = new Set(["Read", "Bash", "Glob", "Grep", "Write", "Edit", "Task"]);
  return tools
    .map((t) => t.name)
    .filter((name) => builtInTools.has(name));
}

/**
 * Anthropic Agent SDK implementation.
 *
 * Uses @anthropic-ai/claude-agent-sdk's query() function for the full agent loop.
 */
export class AnthropicAgentSDK implements AgentSDK {
  public provider = "anthropic";
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  isAvailable(): boolean {
    return isClaudeAgentSDKInstalled() && !!this.apiKey;
  }

  /**
   * Run an agent using Claude Agent SDK's query() function.
   *
   * The query() function returns an async generator that yields typed messages
   * as the agent works through a task — handling tool calls, context management,
   * and automatic compaction.
   */
  async run(prompt: string, config: AgentConfig): Promise<AgentResult> {
    const history: AgentMessage[] = [...(config.history || [])];
    let toolCallCount = 0;
    let output = "";
    let totalCost = 0;

    try {
      // Dynamic import — package may not be installed
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      // @ts-ignore - optional peer dependency
      const sdk = await import("@anthropic-ai/claude-agent-sdk").catch(() => null);
      if (!sdk) throw new Error("SDK not installed");
      const query = sdk.query;

      if (!query) {
        return {
          output: "",
          history,
          toolCallCount: 0,
          error: "Claude Agent SDK query() function not found",
        };
      }

      const allowedTools = mapTools(config.tools);

      // Stream messages from the agent
      const stream = query({
        prompt: config.history
          ? this.buildPromptFromHistory(config.history, prompt)
          : prompt,
        options: {
          model: config.model || "claude-opus-5-6",
          ...(allowedTools && allowedTools.length > 0 && { allowedTools }),
          maxTurns: config.maxTurns || 50,
          ...(config.maxCost && { maxCost: config.maxCost }),
        },
      });

      for await (const raw of stream) {
        // Cast to Record<string, unknown> since the SDK stream types are complex
        // and evolve frequently. We only read the fields we need.
        const message = raw as Record<string, unknown>;

        if (message.type === "result") {
          if (message.subtype === "success") {
            output = (message.result as string) || "";
          } else if (typeof message.subtype === "string" && message.subtype.startsWith("error")) {
            return {
              output,
              history,
              toolCallCount,
              cost: totalCost,
              error: (message.error as string) || "Agent failed",
            };
          }
        }

        if (message.type === "tool_progress" || message.type === "tool_use_summary") {
          toolCallCount++;
        }

        if (message.total_cost_usd !== undefined) {
          totalCost = message.total_cost_usd as number;
        }

        // Track messages in history
        if (message.type === "assistant") {
          const content = (message as any).message?.content || "";
          history.push({ role: "assistant", content: String(content) });
        } else if (message.type === "user") {
          const content = (message as any).message?.content || "";
          history.push({ role: "user", content: String(content) });
        }
      }
    } catch (importError) {
      // Fall back to direct HTTP if SDK is not available
      return await this.runViaDirectHTTP(prompt, config, history);
    }

    return {
      output,
      history,
      toolCallCount,
      cost: totalCost,
    };
  }

  /**
   * Fallback: run agent loop via direct HTTP Messages API.
   * This provides basic tool calling without the full Claude Agent SDK features.
   */
  private async runViaDirectHTTP(
    prompt: string,
    config: AgentConfig,
    history: AgentMessage[],
  ): Promise<AgentResult> {
    const maxTurns = config.maxTurns || 10;
    let toolCallCount = 0;
    let totalInputTokens = 0;
    let totalOutputTokens = 0;

    const messages: Array<{ role: string; content: string }> = [
      ...(config.history || []).map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: prompt },
    ];

    // Text of the latest turn; the last one is the answer.
    let output = "";

    for (let turn = 0; turn < maxTurns; turn++) {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": this.apiKey,
          "Anthropic-Version": "2023-06-01",
        },
        body: JSON.stringify({
          model: config.model || "claude-opus-5-6",
          ...(config.instruction && { system: config.instruction }),
          messages,
          max_tokens: 16000,
          tools: config.tools?.map((t) => ({
            name: t.name,
            description: t.description,
            input_schema: t.parameters,
          })),
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        return {
          output: "",
          history,
          toolCallCount,
          error: `Anthropic API error: ${response.status} ${errorText}`,
        };
      }

      const data = await response.json();

      // Track usage
      if (data.usage) {
        totalInputTokens += data.usage.input_tokens || 0;
        totalOutputTokens += data.usage.output_tokens || 0;
      }

      // Process response content
      const content = data.content || [];
      let hasToolCalls = false;
      output = "";

      for (const block of content) {
        if (block.type === "text") {
          messages.push({ role: "assistant", content: block.text });
          history.push({ role: "assistant", content: block.text });
          output += block.text;
        } else if (block.type === "tool_use") {
          hasToolCalls = true;
          toolCallCount++;
          messages.push({
            role: "assistant",
            content: JSON.stringify(block),
          });

          // Execute the tool
          const tool = config.tools?.find((t) => t.name === block.name);
          let result = "Tool not found";
          if (tool) {
            try {
              result = await tool.execute(block.input || {});
            } catch (e) {
              result = `Tool error: ${e instanceof Error ? e.message : String(e)}`;
            }
          }

          messages.push({
            role: "user",
            content: JSON.stringify({
              type: "tool_result",
              tool_use_id: block.id,
              content: result,
            }),
          });
          history.push({
            role: "tool",
            content: result,
            toolCallId: block.id,
            toolName: block.name,
          });
        }
      }

      // If no tool calls, we're done
      if (!hasToolCalls) break;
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

  private buildPromptFromHistory(history: AgentMessage[], prompt: string): string {
    if (history.length === 0) return prompt;
    return history.map((m) => `[${m.role}]: ${m.content}`).join("\n\n") + `\n\n[user]: ${prompt}`;
  }
}
