/**
 * Qwen/Alibaba provider extension for OMPv1.
 *
 * Covers: Qwen models (Qwen-Max, Qwen-Plus, Qwen-Coder) with batch API
 * via Dashscope and Agent SDK wrapper.
 *
 * OMPv1 native: `qwen-portal.kdl` catalog, `qwen.kdl` class.
 * The Qwen Code CLI wrapper was removed — it was a CLI abstraction.
 */
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";
import {
  BatchStore,
  OpenAICompatibleBatchClient,
  isPluginSettingEnabled,
  registerBatchTools,
} from "@omp-provider-capabilities/core";

export const QWEN_PROVIDER_ID = "qwen";

export default function qwenExtension(pi: ExtensionAPI) {
  const store = new BatchStore();

  let batchClient: OpenAICompatibleBatchClient | null = null;

  pi.on("session_start", async () => {
    pi.logger.debug("Qwen provider extension loaded");
    const apiKey = process.env.DASHSCOPE_API_KEY || "";
    if (apiKey) {
      batchClient = new OpenAICompatibleBatchClient(
        {
          // Keys are regional: Singapore keys need https://dashscope-intl.aliyuncs.com/compatible-mode
          baseUrl: process.env.DASHSCOPE_BATCH_BASE_URL || "https://dashscope.aliyuncs.com/compatible-mode",
          apiKey,
          // Documented, read 2026-12-28, with 50,000 requests and one model:
          // https://www.alibabacloud.com/help/en/model-studio/batch-interfaces-compatible-with-openai
          // Id length: https://www.alibabacloud.com/help/en/model-studio/batch-inference
          limits: { maxBytes: 500 * 1024 * 1024, maxIdLength: 256 },
        },
        store,
        "qwen",
      );
    }
    await store.restore();
  });

  // Settings are read once: a change takes effect the next time OMP starts.
  if (isPluginSettingEnabled("qwen", "batch.enabled", "batch")) {
    registerBatchTools(pi, {
      provider: "qwen",
      label: "Qwen",
      description: "Submit a batch job to Qwen/Alibaba via Dashscope (async, discounted). One model per batch.",
      unavailable: "Qwen batch client not available. Set DASHSCOPE_API_KEY.",
      store,
      getClient: () => batchClient,
    });
  }

  pi.on("session_shutdown", async () => {
    await store.save();
  });
}
export { QwenAgentSDK } from './agent-sdk';
