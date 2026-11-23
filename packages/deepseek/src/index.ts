/**
 * DeepSeek provider extension for OMPv1.
 *
 * Covers: DSH (DeepSeek Harness), DeepSeek models (V3, R1, V4-Pro).
 *
 * OMPv1 native: `deepseek.kdl` catalog entry.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import {
  CredentialResolver,
} from "@omp-provider-capabilities/core";
import type { HarnessDriver } from "@omp-provider-capabilities/harness";
import { createDshAdapter } from "@omp-provider-capabilities/harness";

export const DEEPSEEK_PROVIDER_ID = "deepseek";

export interface DeepSeekCapabilities {
  /** DeepSeek Harness adapter */
  dsh: HarnessDriver;
}

export default function deepseekExtension(pi: ExtensionAPI) {
  const credentialResolver = new CredentialResolver();

  let dshAdapter: HarnessDriver | null = null;

  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("DeepSeek provider extension loaded");
    const creds = await credentialResolver.resolveForProvider("deepseek", ctx);
    if (creds) {
      dshAdapter = createDshAdapter();
    }
  });

  pi.registerTool({
    name: "deepseek_dsh_spawn",
    label: "DeepSeek DSH Spawn",
    description: "Spawn a task via DeepSeek Harness.",
    parameters: pi.zod.object({
      task: pi.zod.string().describe("Task description"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as { task: string };
      if (!dshAdapter) {
        return { content: [{ type: "text", text: "DSH adapter not available." }], isError: true };
      }
      return { content: [{ type: "text", text: `DSH adapter ready for: ${p.task}` }] };
    },
  });

  pi.on("session_shutdown", async () => {
    // cleanup
  });
}
export { DeepSeekAgentSDK } from './agent-sdk';
