/**
 * Devin provider extension for OMPv1.
 *
 * Covers: SWE models (SWE-2, SWE-1.7, Kevin-32B) with Agent SDK wrapper.
 *
 * OMPv1 native: `devin.kdl` catalog, `devin.ts` AI provider (906 lines).
 * The Devin CLI wrapper was removed — OMP handles Devin natively.
 */
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";

export const DEVIN_PROVIDER_ID = "devin";

export default function devinExtension(pi: ExtensionAPI) {
  pi.on("session_start", async () => {
    pi.logger.debug("Devin provider extension loaded");
  });

  pi.on("session_shutdown", async () => {
    // cleanup
  });
}
export { DevinAgentSDK } from './agent-sdk';
