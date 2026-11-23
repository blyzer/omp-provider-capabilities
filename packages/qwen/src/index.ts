/**
 * Qwen/Alibaba provider extension for OMPv1.
 *
 * Covers: Qwen Code harness, Qwen models (Qwen-Max, Qwen-Plus, Qwen-Coder),
 * batch API via Dashscope.
 *
 * OMPv1 native: `qwen-portal.kdl` catalog, `qwen.kdl` class.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import {
  BatchStore,
  CredentialResolver,
  CapabilityRegistry,
  BatchEligibility,
  OpenAICompatibleBatchClient,
} from "@omp-provider-capabilities/core";
import type { HarnessDriver } from "@omp-provider-capabilities/harness";
import { createQwenCodeAdapter } from "@omp-provider-capabilities/harness";

export const QWEN_PROVIDER_ID = "qwen";

export interface QwenCapabilities {
  /** Qwen Code harness adapter */
  qwenCode: HarnessDriver;
  /** Batch API client */
  batchClient: OpenAICompatibleBatchClient | null;
}

export default function qwenExtension(pi: ExtensionAPI) {
  const store = new BatchStore();
  const credentialResolver = new CredentialResolver();
  const registry = new CapabilityRegistry();
  const eligibility = new BatchEligibility(registry);

  let batchClient: OpenAICompatibleBatchClient | null = null;
  let qwenCodeAdapter: HarnessDriver | null = null;

  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("Qwen provider extension loaded");
    const creds = await credentialResolver.resolveForProvider("qwen", ctx);
    if (creds && credentialResolver.isBatchEligible(creds)) {
      const apiKey = process.env.DASHSCOPE_API_KEY || "";
      if (apiKey) {
        batchClient = new OpenAICompatibleBatchClient(
          { baseUrl: "https://dashscope.aliyuncs.com/compatible-mode", apiKey },
          store,
          "qwen",
        );
      }
    }
    qwenCodeAdapter = createQwenCodeAdapter();
    await store.restore();
  });

  pi.registerTool({
    name: "qwen_batch_submit",
    label: "Qwen Batch Submit",
    description: "Submit a batch job to Qwen/Alibaba.",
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
