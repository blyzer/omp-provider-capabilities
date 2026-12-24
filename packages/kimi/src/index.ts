/**
 * Kimi provider extension for OMPv1.
 *
 * Covers: Kimi models (K3.1 Pro by default) with Agent SDK wrapper.
 *
 * OMPv1 native: `moonshot.kdl`, `kimi-code.kdl` catalog entries.
 * The Kimi Code CLI wrapper was removed — it was a CLI abstraction.
 */
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";

export const KIMI_PROVIDER_ID = "kimi";

export default function kimiExtension(pi: ExtensionAPI) {
  pi.on("session_start", async () => {
    pi.logger.debug("Kimi provider extension loaded");
  });

  pi.on("session_shutdown", async () => {
    // cleanup
  });
}
export { KimiAgentSDK } from './agent-sdk';
