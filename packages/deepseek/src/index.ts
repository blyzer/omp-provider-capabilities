/**
 * DeepSeek provider extension for OMPv1.
 *
 * Covers: DeepSeek models (V3, R1, V4-Pro) with Agent SDK wrapper.
 *
 * OMPv1 native: `deepseek.kdl` catalog entry with direct API streaming.
 * The DSH CLI wrapper was removed — OMP handles DeepSeek natively.
 */
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";

export const DEEPSEEK_PROVIDER_ID = "deepseek";

export default function deepseekExtension(pi: ExtensionAPI) {
  pi.on("session_start", async () => {
    pi.logger.debug("DeepSeek provider extension loaded");
  });

  pi.on("session_shutdown", async () => {
    // cleanup
  });
}
export { DeepSeekAgentSDK } from './agent-sdk';
