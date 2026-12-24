/**
 * Kiro agent placeholder.
 *
 * Kiro documents no HTTP API that runs a tool-calling loop. Earlier versions
 * sent the key to an address that Kiro never documented; this one sends nothing.
 */

import type { AgentConfig, AgentResult, AgentSDK } from "@omp-provider-capabilities/core";

const UNSUPPORTED =
  "Kiro has no public chat API. Use @omp-provider-capabilities/kiro-harness, which runs the Kiro CLI.";

export class KiroAgentSDK implements AgentSDK {
  public provider = "kiro";

  constructor(_apiKey?: string) {}

  isAvailable(): boolean {
    return false;
  }

  async run(_prompt: string, config: AgentConfig): Promise<AgentResult> {
    return { output: "", history: [...(config.history ?? [])], toolCallCount: 0, error: UNSUPPORTED };
  }
}
