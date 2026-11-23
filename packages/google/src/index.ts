/**
 * Google provider extension for OMPv1.
 *
 * Covers: Antigravity CLI harness adapter, Gemini models, Vertex AI.
 *
 * OMPv1 native: `google.kdl`, `google-vertex.kdl`, `antigravity-cli.ts`,
 * `google-gemini-cli.ts`, and related files in `packages/ai/src/providers/`.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import {
  CredentialResolver,
} from "@omp-provider-capabilities/core";
import type { HarnessDriver } from "@omp-provider-capabilities/harness";
import { createAntigravityAdapter } from "@omp-provider-capabilities/harness";

export const GOOGLE_PROVIDER_ID = "google";

export interface GoogleCapabilities {
  /** Antigravity CLI harness adapter */
  antigravity: HarnessDriver;
}

export default function googleExtension(pi: ExtensionAPI) {
  const credentialResolver = new CredentialResolver();

  let antigravityAdapter: HarnessDriver | null = null;

  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("Google provider extension loaded");
    const creds = await credentialResolver.resolveForProvider("google", ctx);
    if (creds) {
      antigravityAdapter = createAntigravityAdapter();
    }
  });

  pi.registerTool({
    name: "google_antigravity_spawn",
    label: "Google Antigravity Spawn",
    description: "Spawn a task via Google Antigravity CLI harness.",
    parameters: pi.zod.object({
      task: pi.zod.string().describe("Task description"),
      model: pi.zod.string().optional().describe("Model to use"),
      effort: pi.zod.enum(["low", "medium", "high"]).optional().describe("Effort level"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as { task: string; model?: string; effort?: "low" | "medium" | "high" };
      if (!antigravityAdapter) {
        return { content: [{ type: "text", text: "Antigravity adapter not available." }], isError: true };
      }
      return { content: [{ type: "text", text: `Antigravity adapter ready for: ${p.task}` }] };
    },
  });

  pi.on("session_shutdown", async () => {
    // cleanup
  });
}
export { GoogleAgentSDK } from './agent-sdk';
