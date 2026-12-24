/**
 * OpenAI Agent SDK wrapper.
 *
 * Wraps @openai/agents — a lightweight framework for multi-agent workflows.
 * Provides agents, tools, handoffs, guardrails, sandbox execution, and tracing.
 *
 * Key features:
 * - Agent loop with automatic tool invocation
 * - Handoffs between specialized agents
 * - Guardrails on inputs and outputs
 * - Sandbox agents with isolated filesystem
 * - Built-in tracing
 */

import type {
  AgentSDK,
  AgentConfig,
  AgentResult,
  AgentMessage,
  AgentTool,
} from "@omp-provider-capabilities/core";

/**
 * OpenAI Agent SDK implementation.
 *
 * Uses @openai/agents' Agent and run() for the full agent loop.
 */
export class OpenAIAgentSDK implements AgentSDK {
  public provider = "openai";
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  isAvailable(): boolean {
    return !!this.apiKey;
  }

  /**
   * Run an agent using OpenAI Agents SDK.
   *
   * The run() function handles the full agent loop: tool calls, responses,
   * handoffs, and guardrails — all managed by the SDK.
   */
  async run(prompt: string, config: AgentConfig): Promise<AgentResult> {
    const history: AgentMessage[] = [...(config.history || [])];
    let toolCallCount = 0;
    let output = "";

    try {
      // Dynamic import — package may not be installed
      // @ts-ignore - optional peer dependency
      const { Agent, run } = await import("@openai/agents").catch(() => null);
      if (!Agent || !run) throw new Error("SDK not installed");

      // Build tool definitions for the agent
      const agentTools = config.tools?.map((t) => ({
        name: t.name,
        description: t.description,
        parameters: t.parameters,
        execute: t.execute,
      }));

      const agent = new Agent({
        name: "assistant",
        instructions: config.instruction || "You are a helpful assistant.",
        model: config.model || "gpt-6.1-sol",
        ...(agentTools && agentTools.length > 0 && { tools: agentTools }),
      });

      const result = await run(agent, prompt);
      output = result.finalOutput || "";

      // Track history from the result
      if (result.messages) {
        for (const msg of result.messages) {
          history.push({
            role: msg.role as any,
            content: msg.content || "",
          });
          if (msg.toolCalls) {
            toolCallCount += msg.toolCalls.length;
          }
        }
      }

      return {
        output,
        history,
        toolCallCount,
        usage: result.usage ? {
          inputTokens: result.usage.inputTokens || 0,
          outputTokens: result.usage.outputTokens || 0,
          totalTokens: result.usage.totalTokens || 0,
        } : undefined,
      };
    } catch (importError) {
      // Fall back to direct HTTP if SDK is not available
      return await this.runViaDirectHTTP(prompt, config, history);
    }
  }

  /**
   * Fallback: run agent loop via OpenAI chat completions API.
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
    let output = "";

    const messages: Array<{ role: string; content: string }> = [
      ...(config.instruction ? [{ role: "system", content: config.instruction }] : []),
      ...(config.history || []).map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: prompt },
    ];

    for (let turn = 0; turn < maxTurns; turn++) {
      const body: Record<string, unknown> = {
        model: config.model || "gpt-6.1-sol",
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

      const response = await fetch("https://api.openai.com/v1/chat/completions", {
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
          error: `OpenAI API error: ${response.status} ${errorText}`,
        };
      }

      const data = await response.json();
      const choice = data.choices?.[0];
      if (!choice) break;

      // Track usage
      if (data.usage) {
        totalInputTokens += data.usage.prompt_tokens || 0;
        totalOutputTokens += data.usage.completion_tokens || 0;
      }

      const message = choice.message;
      messages.push({ role: message.role, content: message.content || "" });
      history.push({ role: message.role, content: message.content || "" });

      // Handle tool calls
      if (message.tool_calls && message.tool_calls.length > 0) {
        toolCallCount += message.tool_calls.length;

        for (const toolCall of message.tool_calls) {
          const args = JSON.parse(toolCall.function.arguments || "{}");
          const tool = config.tools?.find((t) => t.name === toolCall.function.name);
          let result = "Tool not found";
          if (tool) {
            try {
              result = await tool.execute(args);
            } catch (e) {
              result = `Tool error: ${e instanceof Error ? e.message : String(e)}`;
            }
          }

          messages.push({
            role: "tool",
            content: result,
          });
          history.push({
            role: "tool",
            content: result,
            toolCallId: toolCall.id,
            toolName: toolCall.function.name,
          });
        }
      } else {
        // No tool calls — done
        if (message.content) {
          output = message.content;
        }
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
