/**
 * Cloudflare Agent SDK wrapper.
 *
 * Wraps Cloudflare Workers AI for multi-turn agent loops via direct HTTP.
 */

import { runChatCompletionsAgent } from "@omp-provider-capabilities/core";
import type { AgentConfig, AgentResult, AgentSDK } from "@omp-provider-capabilities/core";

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

  run(prompt: string, config: AgentConfig): Promise<AgentResult> {
    return runChatCompletionsAgent(prompt, config, {
      provider: this.provider,
      label: "Cloudflare",
      url: `https://api.cloudflare.com/client/v4/accounts/${this.accountId}/ai/v1/chat/completions`,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
      defaultModel: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
      replayReasoning: false,
      body: {
        max_tokens: 4096,
      },
    });
  }
}
