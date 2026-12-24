/**
 * xAI agent: a multi-turn tool-calling loop over the Responses API. xAI treats
 * Chat Completions as legacy, and only Responses carries reasoning between turns.
 */

import { runResponsesAgent } from "@omp-provider-capabilities/core";
import type { AgentConfig, AgentResult, AgentSDK } from "@omp-provider-capabilities/core";

export class xAIAgentSDK implements AgentSDK {
  public provider = "xai";
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  isAvailable(): boolean {
    return !!this.apiKey;
  }

  run(prompt: string, config: AgentConfig): Promise<AgentResult> {
    return runResponsesAgent(prompt, config, {
      provider: this.provider,
      label: "xAI",
      url: "https://api.x.ai/v1/responses",
      headers: { Authorization: `Bearer ${this.apiKey}` },
      defaultModel: "grok-4.6",
      body: { include: ["reasoning.encrypted_content"] },
    });
  }
}
