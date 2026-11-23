/**
 * Kiro provider extension for OMPv1.
 *
 * Covers: Kiro harness (ACP), Kiro models.
 *
 * OMPv1 native: `kiro.kdl` catalog, `kiro/stream.ts` AI provider.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import {
  CredentialResolver,
} from "@omp-provider-capabilities/core";
import type { HarnessDriver } from "@omp-provider-capabilities/harness";
import { createKiroAdapter } from "@omp-provider-capabilities/harness";

export const KIRO_PROVIDER_ID = "kiro";

export interface KiroCapabilities {
  /** Kiro harness adapter (ACP) */
  kiro: HarnessDriver;
}

export default function kiroExtension(pi: ExtensionAPI) {
  const credentialResolver = new CredentialResolver();

  let kiroAdapter: HarnessDriver | null = null;

  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("Kiro provider extension loaded");
    const creds = await credentialResolver.resolveForProvider("kiro", ctx);
    if (creds) {
      kiroAdapter = createKiroAdapter();
    }
  });

  pi.registerTool({
    name: "kiro_spawn",
    label: "Kiro Spawn",
    description: "Spawn a task via Kiro harness (ACP).",
    parameters: pi.zod.object({
      task: pi.zod.string().describe("Task description"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as { task: string };
      if (!kiroAdapter) {
        return { content: [{ type: "text", text: "Kiro adapter not available." }], isError: true };
      }
      return { content: [{ type: "text", text: `Kiro adapter ready for: ${p.task}` }] };
    },
  });

  pi.on("session_shutdown", async () => {
    // cleanup
  });
}
export { KiroAgentSDK } from './agent-sdk';
