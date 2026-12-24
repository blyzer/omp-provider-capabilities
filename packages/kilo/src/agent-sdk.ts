/**
 * Kilo Agent SDK wrapper.
 *
 * Wraps Kilo Code's gateway API for multi-turn agent loops via direct HTTP.
 */

import { runChatCompletionsAgent } from "@omp-provider-capabilities/core";
import type { AgentConfig, AgentResult, AgentSDK } from "@omp-provider-capabilities/core";

export class KiloAgentSDK implements AgentSDK {
  public provider = "kilo";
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
      label: "Kilo",
      url: "https://ai-gateway.kilo.ai/api/v1/chat/completions",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
      defaultModel: "kilo-auto/efficient",
      body: {
        // Includes reasoning tokens, so a small cap can leave no room for the answer.
        max_tokens: 16000,
      },
    });
  }
}
