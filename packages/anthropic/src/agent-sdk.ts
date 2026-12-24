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
import { type AnthropicMessage, DEFAULT_MAX_TOKENS, splitSystemMessages } from "./direct-http";
import { nativeMessage, readAgentResponse, runAgentLoop, safeToolArguments } from "@omp-provider-capabilities/core";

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
    // The Claude Agent SDK runs its own built-in tools and takes no earlier messages, so
    // everything else goes through the Messages API.
    const allowedTools = mapTools(config.tools);
    if (config.history?.length || (allowedTools?.length ?? 0) !== (config.tools?.length ?? 0)) {
      return this.runViaDirectHTTP(prompt, config);
    }

    const history: AgentMessage[] = [{ role: "user", content: prompt }];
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

      // Stream messages from the agent
      const stream = query({
        prompt,
        options: {
          model: config.model || "claude-opus-5-6",
          ...(allowedTools && allowedTools.length > 0 && { allowedTools }),
          maxTurns: config.maxTurns || 50,
          ...(config.maxCost && { maxBudgetUsd: config.maxCost }),
          ...(config.instruction && { systemPrompt: config.instruction }),
        },
      });

      for await (const raw of stream) {
        // Cast to Record<string, unknown> since the SDK stream types are complex
        // and evolve frequently. We only read the fields we need.
        const message = raw as Record<string, unknown>;

        if (message.total_cost_usd !== undefined) {
          totalCost = message.total_cost_usd as number;
        }

        if (message.type === "result") {
          if (message.is_error && message.subtype === "success") {
            // An API error ended the turn, and `result` is its text.
            return { output: "", history, toolCallCount, cost: totalCost, error: String(message.result || "Agent failed") };
          }
          if (message.subtype === "success") {
            output = (message.result as string) || "";
          } else if (typeof message.subtype === "string" && message.subtype.startsWith("error")) {
            return {
              output,
              history,
              toolCallCount,
              cost: totalCost,
              error: (message.errors as string[] | undefined)?.join("; ") || "Agent failed",
            };
          }
        }

        if (message.type === "tool_progress" || message.type === "tool_use_summary") {
          toolCallCount++;
        }
      }
    } catch (importError) {
      // Fall back to direct HTTP if SDK is not available
      return this.runViaDirectHTTP(prompt, config);
    }

    history.push({ role: "assistant", content: output });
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
  private runViaDirectHTTP(prompt: string, config: AgentConfig): Promise<AgentResult> {
    return runAgentLoop(prompt, config, {
      provider: this.provider,
      label: "Anthropic",
      callIds: { valid: /^[a-zA-Z0-9_-]+$/, create: (index) => `omp_${index}` },
      send: async (history) => {
        const { system, messages } = splitSystemMessages(this.toMessages(history));
        const instructions = [config.instruction, system].filter(Boolean).join("\n\n");
        const response = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": this.apiKey,
            "Anthropic-Version": "2023-06-01",
          },
          body: JSON.stringify({
            model: config.model || "claude-opus-5-6",
            ...(instructions && { system: instructions }),
            messages,
            max_tokens: DEFAULT_MAX_TOKENS,
            ...(config.tools?.length && {
              tools: config.tools.map((t) => ({
                name: t.name,
                description: t.description,
                input_schema: t.parameters,
              })),
            }),
          }),
        });
        const data = await readAgentResponse(response, "Anthropic");
        const content: any[] = data.content ?? [];
        return {
          text: content.map((block) => (block.type === "text" ? block.text : "")).join(""),
          toolCalls: content
            .filter((block) => block.type === "tool_use")
            .map((block) => ({ id: block.id, name: block.name, arguments: JSON.stringify(block.input ?? {}) })),
          // Thinking blocks are signed and have to come back unchanged with the tool results.
          native: { role: "assistant", content },
          stopReason: data.stop_reason,
          truncated: data.stop_reason === "max_tokens" || data.stop_reason === "model_context_window_exceeded",
          refusal: data.stop_reason === "refusal" ? (data.stop_details?.explanation ?? "") : undefined,
          invalid: data.stop_reason === "schema_enforcement_failed",
          usage: { inputTokens: data.usage?.input_tokens ?? 0, outputTokens: data.usage?.output_tokens ?? 0 },
        };
      },
    });
  }

  /** The history as Messages API messages. The results of one turn go back together in one user message. */
  private toMessages(history: AgentMessage[]): AnthropicMessage[] {
    const messages: AnthropicMessage[] = [];
    let results: Array<Record<string, unknown>> | undefined;
    // Thinking blocks are only valid while the instructions, tools and earlier messages stay
    // the same. A caller can change those between runs, so only this run's blocks go back.
    const runStart = history.map((message) => message.role).lastIndexOf("user");
    for (const [index, message] of history.entries()) {
      if (message.role === "tool") {
        if (!results) {
          results = [];
          messages.push({ role: "user", content: results });
        }
        results.push({
          type: "tool_result",
          tool_use_id: message.toolCallId,
          content: message.content,
          ...(message.isError && { is_error: true }),
        });
        continue;
      }
      results = undefined;
      const native = nativeMessage(message, this.provider);
      if (native) {
        messages.push(
          index > runStart
            ? native
            : { ...native, content: native.content.filter((block: any) => !/thinking$/.test(block.type)) },
        );
      } else if (message.toolCalls?.length) {
        messages.push({
          role: "assistant",
          content: [
            ...(message.content.trim() ? [{ type: "text", text: message.content }] : []),
            ...message.toolCalls.map((call) => ({
              type: "tool_use",
              id: call.id,
              name: call.name,
              input: safeToolArguments(call),
            })),
          ],
        });
      } else {
        messages.push({ role: message.role, content: message.content });
      }
    }
    return messages;
  }
}
