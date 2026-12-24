/**
 * Kimi Agent SDK wrapper.
 *
 * Wraps Kimi's API for multi-turn agent loops via direct HTTP.
 */

import { runChatCompletionsAgent } from "@omp-provider-capabilities/core";
import type { AgentConfig, AgentResult, AgentSDK } from "@omp-provider-capabilities/core";

export class KimiAgentSDK implements AgentSDK {
  public provider = "kimi";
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
      label: "Kimi",
      url: "https://api.moonshot.cn/v1/chat/completions",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
      defaultModel: "kimi-k3.1-pro",
      body: {
        // Includes reasoning tokens, so a small cap can leave no room for the answer.
        max_completion_tokens: 16000,
      },
    });
  }
}
