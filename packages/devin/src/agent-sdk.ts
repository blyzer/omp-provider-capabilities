/**
 * Devin agent placeholder.
 *
 * Devin documents no HTTP API that runs a tool-calling loop. Earlier versions
 * sent the key to an address that Devin never documented; this one sends nothing.
 */

import type { AgentConfig, AgentResult, AgentSDK } from "@omp-provider-capabilities/core";

const UNSUPPORTED =
  "Devin has no public chat API. Use the Devin provider built into OMPv1.";

export class DevinAgentSDK implements AgentSDK {
  public provider = "devin";

  constructor(_apiKey?: string) {}

  isAvailable(): boolean {
    return false;
  }

  async run(_prompt: string, config: AgentConfig): Promise<AgentResult> {
    return { output: "", history: [...(config.history ?? [])], toolCallCount: 0, error: UNSUPPORTED };
  }
}
