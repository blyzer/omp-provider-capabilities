/**
 * Kilo provider extension for OMPv1.
 *
 * Covers: Kilo Code harness (ACP), Kilo gateway (500+ models from 60+ providers).
 *
 * OMPv1 native: `kilo.kdl` catalog entry.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import {
  CredentialResolver,
} from "@omp-provider-capabilities/core";
import type { HarnessDriver } from "@omp-provider-capabilities/harness";
import { createKiloCodeAdapter } from "@omp-provider-capabilities/harness";

export const KILO_PROVIDER_ID = "kilo";

export interface KiloCapabilities {
  /** Kilo Code harness adapter (ACP) */
  kiloCode: HarnessDriver;
}

export default function kiloExtension(pi: ExtensionAPI) {
  const credentialResolver = new CredentialResolver();

  let kiloCodeAdapter: HarnessDriver | null = null;

  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("Kilo provider extension loaded");
    const creds = await credentialResolver.resolveForProvider("kilo", ctx);
    if (creds) {
      kiloCodeAdapter = createKiloCodeAdapter();
    }
  });

  pi.registerTool({
    name: "kilo_spawn",
    label: "Kilo Code Spawn",
    description: "Spawn a task via Kilo Code harness (ACP).",
    parameters: pi.zod.object({
      task: pi.zod.string().describe("Task description"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as { task: string };
      if (!kiloCodeAdapter) {
        return { content: [{ type: "text", text: "Kilo Code adapter not available." }], isError: true };
      }
      return { content: [{ type: "text", text: `Kilo Code adapter ready for: ${p.task}` }] };
    },
  });

  pi.on("session_shutdown", async () => {
    // cleanup
  });
}
export { KiloAgentSDK } from './agent-sdk';
