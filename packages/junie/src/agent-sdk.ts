/**
 * Junie agent placeholder.
 *
 * Junie documents no HTTP API that runs a tool-calling loop. Earlier versions
 * sent the key to an address that Junie never documented; this one sends nothing.
 */

import type { AgentConfig, AgentResult, AgentSDK } from "@omp-provider-capabilities/core";

const UNSUPPORTED =
  "Junie has no public chat API. Use the Junie CLI, or the package of the provider whose key you use with Junie.";

export class JunieAgentSDK implements AgentSDK {
  public provider = "junie";

  constructor(_apiKey?: string) {}

  isAvailable(): boolean {
    return false;
  }

  async run(_prompt: string, config: AgentConfig): Promise<AgentResult> {
    return { output: "", history: [...(config.history ?? [])], toolCallCount: 0, error: UNSUPPORTED };
  }
}
