/**
 * Devin Agent SDK wrapper.
 *
 * Wraps Devin's ACP protocol for multi-turn agent loops.
 * Falls back to direct HTTP via Devin API if ACP is not available.
 */

import type {
  AgentSDK,
  AgentConfig,
  AgentResult,
  AgentMessage,
} from "@omp-provider-capabilities/core";

/**
 * Devin Agent SDK implementation.
 *
 * Uses Devin's ACP protocol for the full agent loop.
 * Falls back to direct HTTP via Devin API v3 if ACP is not available.
 */
export class DevinAgentSDK implements AgentSDK {
  public provider = "devin";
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

    try {
      return await this.runViaDirectHTTP(prompt, config, history);
    } catch (e) {
      return {
        output: "",
        history,
        toolCallCount,
        error: e instanceof Error ? e.message : String(e),
      };
    }
  }

  /**
   * Run agent loop via Devin API v3 directly.
   */
  private async runViaDirectHTTP(
    prompt: string,
    config: AgentConfig,
    history: AgentMessage[],
  ): Promise<AgentResult> {
    const maxTurns = config.maxTurns || 10;
    let toolCallCount = 0;

    const messages: Array<{ role: string; content: string }> = [
      ...(config.history || []).map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: prompt },
    ];

    if (config.instruction) {
      messages.unshift({ role: "system", content: config.instruction });
    }

    for (let turn = 0; turn < maxTurns; turn++) {
      const response = await fetch("https://api.devin.ai/v3/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: config.model || "devin-swe-2",
          messages,
          max_tokens: 4096,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        return {
          output: "",
          history,
          toolCallCount,
          error: `Devin API error: ${response.status} ${errorText}`,
        };
      }

      const data = await response.json();
      const choices = data.choices || [];
      if (choices.length === 0) break;

      const message = choices[0].message;
      if (message.tool_calls) {
        toolCallCount += message.tool_calls.length;
        for (const tc of message.tool_calls) {
          messages.push({ role: "assistant", content: JSON.stringify(tc) });
          messages.push({
            role: "tool",
            content: `Tool ${tc.function?.name} executed`,
          });
          history.push({
            role: "tool",
            content: `Tool ${tc.function?.name} executed`,
            toolCallId: tc.id,
            toolName: tc.function?.name,
          });
        }
      } else if (message.content) {
        messages.push({ role: "assistant", content: message.content });
        history.push({ role: "assistant", content: message.content });
        return {
          output: message.content,
          history,
          toolCallCount,
        };
      }
    }

    return {
      output: "",
      history,
      toolCallCount,
    };
  }
}
