/**
 * Meta provider extension for OMPv1.
 *
 * Covers: Muse models (Spark 1.1-1.3, Wonder, Ember), Agent SDK wrapper,
 * and Muse Code harness adapter using @muse-code/sdk.
 *
 * OMPv1 native: `meta.kdl`, `muse-code.kdl` catalog entries.
 */
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";

export const META_PROVIDER_ID = "meta";

export default function metaExtension(pi: ExtensionAPI) {
  pi.on("session_start", async () => {
    pi.logger.debug("Meta provider extension loaded");
  });

  pi.on("session_shutdown", async () => {
    // cleanup
  });
}
export { MetaAgentSDK } from './agent-sdk';
// For Muse Code harness, install separately:
//   omp plugin install @omp-provider-capabilities/muse-code-harness
