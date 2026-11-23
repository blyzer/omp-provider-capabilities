/** Together AI provider extension for OMPv1. */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import {
  BatchStore,
  CredentialResolver,
  CapabilityRegistry,
  BatchEligibility,
  OpenAICompatibleBatchClient,
} from "@omp-provider-capabilities/core";

export default function togetherExtension(pi: ExtensionAPI) {
  const store = new BatchStore();
  const credentialResolver = new CredentialResolver();
  const registry = new CapabilityRegistry();
  const eligibility = new BatchEligibility(registry);

  let batchClient: OpenAICompatibleBatchClient | null = null;

  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("Together AI provider extension loaded");
    const creds = await credentialResolver.resolveForProvider("together", ctx);
    if (creds && credentialResolver.isBatchEligible(creds)) {
      const apiKey = process.env.TOGETHER_API_KEY || "";
      if (apiKey) {
        batchClient = new OpenAICompatibleBatchClient(
          { baseUrl: "https://api.together.xyz", apiKey },
          store,
          "together",
        );
      }
    }
    await store.restore();
  });

  pi.registerTool({
    name: "together_batch_submit",
    label: "Together AI Batch Submit",
    description: "Submit a batch job to Together AI.",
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
        return { content: [{ type: "text", text: "Together AI batch client not available." }], isError: true };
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
export { TogetherAgentSDK } from './agent-sdk';
