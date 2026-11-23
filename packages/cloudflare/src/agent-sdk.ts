/**
 * Cloudflare Agent SDK wrapper.
 *
 * Wraps Cloudflare Workers AI for multi-turn agent loops via direct HTTP.
 */

import type {
  AgentSDK,
  AgentConfig,
  AgentResult,
  AgentMessage,
} from "@omp-provider-capabilities/core";

export class CloudflareAgentSDK implements AgentSDK {
  public provider = "cloudflare";
  private accountId: string;
  private apiKey: string;

  constructor(accountId: string, apiKey: string) {
    this.accountId = accountId;
    this.apiKey = apiKey;
  }

  isAvailable(): boolean {
    return !!this.accountId && !!this.apiKey;
  }

  async run(prompt: string, config: AgentConfig): Promise<AgentResult> {
    const history: AgentMessage[] = [...(config.history || [])];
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
      const response = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${this.accountId}/ai/v1/chat/completions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${this.apiKey}`,
          },
          body: JSON.stringify({
            model: config.model || "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
            messages,
            max_tokens: 4096,
          }),
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        return { output: "", history, toolCallCount, error: `Cloudflare API error: ${response.status} ${errorText}` };
      }

      const data = await response.json();
      const choices = data.result?.choices || data.choices || [];
      if (choices.length === 0) break;

      const message = choices[0].message;
      if (message.content) {
        messages.push({ role: "assistant", content: message.content });
        history.push({ role: "assistant", content: message.content });
        return { output: message.content, history, toolCallCount };
      }
    }

    return { output: "", history, toolCallCount };
  }
}
