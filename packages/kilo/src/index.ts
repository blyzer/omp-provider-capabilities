/**
 * Kilo provider extension for OMPv1.
 *
 * Covers: Kilo gateway (500+ models from 60+ providers) with Agent SDK wrapper.
 *
 * OMPv1 native: `kilo.kdl` catalog entry.
 * The Kilo Code CLI wrapper was removed — it was a CLI abstraction.
 */
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";

export const KILO_PROVIDER_ID = "kilo";

export default function kiloExtension(pi: ExtensionAPI) {
  pi.on("session_start", async () => {
    pi.logger.debug("Kilo provider extension loaded");
  });

  pi.on("session_shutdown", async () => {
    // cleanup
  });
}
export { KiloAgentSDK } from './agent-sdk';
