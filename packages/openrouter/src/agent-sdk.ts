/**
 * OpenRouter Agent SDK wrapper.
 *
 * Wraps OpenRouter's API for multi-turn agent loops via direct HTTP.
 */

import { runChatCompletionsAgent } from "@omp-provider-capabilities/core";
import type { AgentConfig, AgentResult, AgentSDK } from "@omp-provider-capabilities/core";

export class OpenRouterAgentSDK implements AgentSDK {
  public provider = "openrouter";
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
      label: "OpenRouter",
      url: "https://openrouter.ai/api/v1/chat/completions",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "HTTP-Referer": "https://github.com/blyzer/omp-provider-capabilities",
        "X-Title": "OMP Provider Capabilities",
      },
      defaultModel: "anthropic/claude-sonnet-5.6",
      body: {
        // Includes reasoning tokens, so a small cap can leave no room for the answer.
        max_tokens: 16000,
      },
    });
  }
}
