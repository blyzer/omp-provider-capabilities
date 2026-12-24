/**
 * Together AI Agent SDK wrapper.
 *
 * Wraps Together AI's API for multi-turn agent loops via direct HTTP.
 */

import { runChatCompletionsAgent } from "@omp-provider-capabilities/core";
import type { AgentConfig, AgentResult, AgentSDK } from "@omp-provider-capabilities/core";

export class TogetherAgentSDK implements AgentSDK {
  public provider = "together";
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
      label: "Together",
      url: "https://api.together.ai/v1/chat/completions",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
      defaultModel: "zai-org/GLM-5.3-Flash",
      body: {
        // Includes reasoning tokens, so a small cap can leave no room for the answer.
        max_tokens: 16000,
      },
    });
  }
}
