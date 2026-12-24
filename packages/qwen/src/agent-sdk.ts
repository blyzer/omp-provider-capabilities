/**
 * Qwen Agent SDK wrapper.
 *
 * Wraps Qwen's API for multi-turn agent loops via direct HTTP.
 */

import { runChatCompletionsAgent } from "@omp-provider-capabilities/core";
import type { AgentConfig, AgentResult, AgentSDK } from "@omp-provider-capabilities/core";

export class QwenAgentSDK implements AgentSDK {
  public provider = "qwen";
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
      label: "Qwen",
      url: "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
      defaultModel: "qwen3.7-plus",
      body: {
        // Includes reasoning tokens, so a small cap can leave no room for the answer.
        max_completion_tokens: 16000,
      },
    });
  }
}
