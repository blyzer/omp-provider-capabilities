/**
 * Mistral agent: a multi-turn tool-calling loop over Chat Completions. The
 * hosted tools are in the package's `mistral_agent_call` tool.
 */

import { runChatCompletionsAgent } from "@omp-provider-capabilities/core";
import type { AgentConfig, AgentResult, AgentSDK } from "@omp-provider-capabilities/core";

export class MistralAgentSDK implements AgentSDK {
  public provider = "mistral";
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
      label: "Mistral",
      url: "https://api.mistral.ai/v1/chat/completions",
      headers: { Authorization: `Bearer ${this.apiKey}` },
      defaultModel: "mistral-large-latest",
      // Mistral returns reasoning inside `content` and rejects fields it does not know.
      replayReasoning: false,
      // Older models accept only ids of nine letters and digits.
      callIds: { valid: /^[a-zA-Z0-9]{9}$/, create: (index) => `omp${String(index).padStart(6, "0")}` },
    });
  }
}
