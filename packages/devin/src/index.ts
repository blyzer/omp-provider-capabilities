/**
 * Devin provider extension for OMPv1.
 *
 * Covers: Devin AI harness (ACP + REST fallback), SWE models (SWE-2, SWE-1.7, Kevin-32B).
 *
 * OMPv1 native: `devin.kdl` catalog, `devin.ts` AI provider.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import {
  CredentialResolver,
} from "@omp-provider-capabilities/core";
import type { HarnessDriver } from "@omp-provider-capabilities/harness";
import { createDevinAdapter } from "@omp-provider-capabilities/harness";

export const DEVIN_PROVIDER_ID = "devin";

export interface DevinCapabilities {
  /** Devin AI harness adapter (ACP + REST) */
  devin: HarnessDriver;
}

export default function devinExtension(pi: ExtensionAPI) {
  const credentialResolver = new CredentialResolver();

  let devinAdapter: HarnessDriver | null = null;

  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("Devin provider extension loaded");
    const creds = await credentialResolver.resolveForProvider("devin", ctx);
    if (creds) {
      devinAdapter = createDevinAdapter();
    }
  });

  pi.registerTool({
    name: "devin_spawn",
    label: "Devin Spawn",
    description: "Spawn a task via Devin AI harness (ACP or REST).",
    parameters: pi.zod.object({
      task: pi.zod.string().describe("Task description"),
      mode: pi.zod.enum(["acp", "rest"]).optional().describe("Protocol mode"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as { task: string; mode?: "acp" | "rest" };
      if (!devinAdapter) {
        return { content: [{ type: "text", text: "Devin adapter not available." }], isError: true };
      }
      return { content: [{ type: "text", text: `Devin adapter ready for: ${p.task}` }] };
    },
  });

  pi.on("session_shutdown", async () => {
    // cleanup
  });
}
export { DevinAgentSDK } from './agent-sdk';
