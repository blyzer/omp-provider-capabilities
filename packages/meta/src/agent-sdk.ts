/**
 * Meta Agent SDK wrapper.
 *
 * Wraps Meta's Muse models for multi-turn agent loops via direct HTTP.
 */

import { runChatCompletionsAgent } from "@omp-provider-capabilities/core";
import type { AgentConfig, AgentResult, AgentSDK } from "@omp-provider-capabilities/core";

/**
 * Meta Agent SDK implementation.
 *
 * Uses Meta's Muse API for the full agent loop with tool calling.
 */
export class MetaAgentSDK implements AgentSDK {
  public provider = "meta";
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
      label: "Meta",
      url: "https://api.meta.ai/v1/chat/completions",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
      defaultModel: "muse-spark-1.3",
      body: {
        // Includes reasoning tokens, so a small cap can leave no room for the answer.
        max_completion_tokens: 16000,
      },
    });
  }
}
