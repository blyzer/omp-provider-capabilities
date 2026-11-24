/**
 * Google provider extension for OMPv1.
 *
 * Covers: Gemini models, Vertex AI with Agent SDK wrapper.
 *
 * OMPv1 native: `google.kdl`, `google-vertex.kdl`, `antigravity-cli.ts` (~600 lines).
 * The Antigravity CLI wrapper was removed — OMP handles Google natively.
 */
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";

export const GOOGLE_PROVIDER_ID = "google";

export default function googleExtension(pi: ExtensionAPI) {
  pi.on("session_start", async () => {
    pi.logger.debug("Google provider extension loaded");
  });

  pi.on("session_shutdown", async () => {
    // cleanup
  });
}
export { GoogleAgentSDK } from './agent-sdk';
// For Google ADK harness: omp plugin install @omp-provider-capabilities/google-adk
// Antigravity CLI remains OMPv1-native.
