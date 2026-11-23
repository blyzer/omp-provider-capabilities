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
        { baseUrl: "https://dashscope.aliyuncs.com/compatible-mode", apiKey },
        store,
        "qwen",
      );
    }
    await store.restore();
  });

  pi.registerTool({
    name: "qwen_batch_submit",
    label: "Qwen Batch Submit",
    description: "Submit a batch job to Qwen/Alibaba via Dashscope.",
    parameters: pi.zod.object({
      requests: pi.zod
        .array(
          pi.zod.object({
            id: pi.zod.string().describe("Unique request ID"),
            model: pi.zod.string().describe("Model name"),
            messages: pi.zod
              .array(
                pi.zod.object({
                  role: pi.zod.enum(["system", "user", "assistant"]).describe("Message role"),
                  content: pi.zod.string().describe("Message content"),
                }),
              )
              .describe("Messages"),
          }),
        )
        .describe("Batch requests"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as { requests: Array<{ id: string; model: string; messages: Array<{ role: string; content: string }> }> };
      if (!batchClient) {
        return { content: [{ type: "text", text: "Qwen batch client not available." }], isError: true };
      }
      try {
        const job = await batchClient.submit(p.requests);
        return { content: [{ type: "text", text: `Batch submitted: ${job.id}` }], details: { job } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: `Batch submit failed: ${msg}` }], isError: true };
      }
    },
  });

  pi.on("session_shutdown", async () => {
    await store.save();
  });
}
export { QwenAgentSDK } from './agent-sdk';
