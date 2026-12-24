/**
 * DeepSeek Agent SDK wrapper.
 *
 * Wraps DeepSeek's API for multi-turn agent loops via direct HTTP.
 */

import { nativeMessage, runChatCompletionsAgent } from "@omp-provider-capabilities/core";
import type { AgentConfig, AgentResult, AgentSDK } from "@omp-provider-capabilities/core";

export class DeepSeekAgentSDK implements AgentSDK {
  public provider = "deepseek";
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  isAvailable(): boolean {
    return !!this.apiKey;
  }

  run(prompt: string, config: AgentConfig): Promise<AgentResult> {
    return runChatCompletionsAgent(prompt, config, {
      provider: this.provider,
      label: "DeepSeek",
      url: "https://api.deepseek.com/chat/completions",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
      defaultModel: "deepseek-v4-pro",
      body: (history) => ({
        // Includes reasoning tokens, so a small cap can leave no room for the answer.
        max_tokens: 16000,
        // With tools, DeepSeek rejects earlier assistant turns that lack its own reasoning,
        // such as those another provider wrote.
        ...(config.tools?.length &&
          history.some((m) => m.role === "assistant" && !nativeMessage(m, this.provider)) && {
            thinking: { type: "disabled" },
          }),
      }),
    });
  }
}
