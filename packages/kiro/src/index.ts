/**
 * Kiro provider extension for OMPv1.
 *
 * Covers: Kiro models with Agent SDK wrapper.
 *
 * OMPv1 native: `kiro.kdl` catalog, `kiro/stream.ts` AI provider.
 * The Kiro CLI wrapper was removed — it was a CLI abstraction.
 */
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";

export const KIRO_PROVIDER_ID = "kiro";

export default function kiroExtension(pi: ExtensionAPI) {
  pi.on("session_start", async () => {
    pi.logger.debug("Kiro provider extension loaded");
  });

  pi.on("session_shutdown", async () => {
    // cleanup
  });
}
export { KiroAgentSDK } from './agent-sdk';
