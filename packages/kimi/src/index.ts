/**
 * Kimi provider extension for OMPv1.
 *
 * Covers: Kimi Code harness (CLI + ACP), Kimi models (K2, K2.7-Code).
 *
 * OMPv1 native: `moonshot.kdl`, `kimi-code.kdl` catalog entries.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import {
  CredentialResolver,
} from "@omp-provider-capabilities/core";
import type { HarnessDriver } from "@omp-provider-capabilities/harness";
import { createKimiCodeAdapter } from "@omp-provider-capabilities/harness";

export const KIMI_PROVIDER_ID = "kimi";

export interface KimiCapabilities {
  /** Kimi Code harness adapter */
  kimiCode: HarnessDriver;
}

export default function kimiExtension(pi: ExtensionAPI) {
  const credentialResolver = new CredentialResolver();

  let kimiCodeAdapter: HarnessDriver | null = null;

  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("Kimi provider extension loaded");
    const creds = await credentialResolver.resolveForProvider("kimi", ctx);
    if (creds) {
      kimiCodeAdapter = createKimiCodeAdapter();
    }
  });

  pi.registerTool({
    name: "kimi_spawn",
    label: "Kimi Code Spawn",
    description: "Spawn a task via Kimi Code harness.",
    parameters: pi.zod.object({
      task: pi.zod.string().describe("Task description"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as { task: string };
      if (!kimiCodeAdapter) {
        return { content: [{ type: "text", text: "Kimi Code adapter not available." }], isError: true };
      }
      return { content: [{ type: "text", text: `Kimi Code adapter ready for: ${p.task}` }] };
    },
  });

  pi.on("session_shutdown", async () => {
    // cleanup
  });
}
export { KimiAgentSDK } from './agent-sdk';
