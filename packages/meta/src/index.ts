/**
 * Meta provider extension for OMPv1.
 *
 * Covers: Muse Code harness, Muse models (Spark 1.1-1.3, Wonder, Ember).
 *
 * OMPv1 native: `meta.kdl`, `muse-code.kdl` catalog entries.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import {
  CredentialResolver,
} from "@omp-provider-capabilities/core";
import type { HarnessDriver } from "@omp-provider-capabilities/harness";
import { createMuseCodeAdapter } from "@omp-provider-capabilities/harness";

export const META_PROVIDER_ID = "meta";

export interface MetaCapabilities {
  /** Muse Code harness adapter */
  museCode: HarnessDriver;
}

export default function metaExtension(pi: ExtensionAPI) {
  const credentialResolver = new CredentialResolver();

  let museCodeAdapter: HarnessDriver | null = null;

  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("Meta provider extension loaded");
    const creds = await credentialResolver.resolveForProvider("meta", ctx);
    if (creds) {
      museCodeAdapter = createMuseCodeAdapter();
    }
  });

  pi.registerTool({
    name: "meta_muse_spawn",
    label: "Meta Muse Code Spawn",
    description: "Spawn a task via Meta Muse Code harness.",
    parameters: pi.zod.object({
      task: pi.zod.string().describe("Task description"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as { task: string };
      if (!museCodeAdapter) {
        return { content: [{ type: "text", text: "Muse Code adapter not available." }], isError: true };
      }
      return { content: [{ type: "text", text: `Muse Code adapter ready for: ${p.task}` }] };
    },
  });

  pi.on("session_shutdown", async () => {
    // cleanup
  });
}
export { MetaAgentSDK } from './agent-sdk';
