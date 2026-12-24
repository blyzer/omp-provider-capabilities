/** OpenAI agent: a multi-turn tool-calling loop over the Responses API. */

import type {
  AgentSDK,
  AgentConfig,
  AgentResult,
} from "@omp-provider-capabilities/core";
import { runResponsesAgent } from "@omp-provider-capabilities/core";

export class OpenAIAgentSDK implements AgentSDK {
  public provider = "openai";
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  isAvailable(): boolean {
    return !!this.apiKey;
  }

  /** The loop over the Responses API. Current models only support tools there, not in Chat Completions. */
  run(prompt: string, config: AgentConfig): Promise<AgentResult> {
    return runResponsesAgent(prompt, config, {
      provider: this.provider,
      label: "OpenAI",
      url: "https://api.openai.com/v1/responses",
      headers: { Authorization: `Bearer ${this.apiKey}` },
      defaultModel: "gpt-6.1-sol",
      // Tool schemas come from the caller and may not meet the strict-mode rules.
      tool: { strict: false },
    });
  }
}
