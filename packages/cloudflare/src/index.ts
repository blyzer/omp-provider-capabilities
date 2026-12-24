/** Cloudflare Workers AI provider extension for OMPv1. */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import {
  BatchStore,
  CredentialResolver,
  CapabilityRegistry,
  BatchEligibility,
  BatchJob,
  BatchJobStatus,
  BatchRequest,
  BatchResult,
} from "@omp-provider-capabilities/core";

/**
 * Cloudflare batch client using queue-based async API.
 * Cloudflare Workers AI uses `queueRequest: true` to queue requests,
 * then polls for results.
 */
export class CloudflareBatchClient {
  private apiKey: string;
  private account_id: string;
  private store: BatchStore;

  constructor(apiKey: string, account_id: string, store: BatchStore) {
    this.apiKey = apiKey;
    this.account_id = account_id;
    this.store = store;
  }

  async submit(requests: BatchRequest[]): Promise<BatchJob> {
    const job = this.store.createJob({
      provider: "cloudflare",
      status: BatchJobStatus.PENDING,
      requests,
      results: [],
      maxRetries: 3,
      inputHash: this.hashRequests(requests),
    });

    try {
      this.store.updateStatus(job.id, BatchJobStatus.VALIDATING);
      this.store.updateStatus(job.id, BatchJobStatus.SUBMITTING);

      // One queued call runs one model, so a batch cannot mix models.
      const models = [...new Set(requests.map((req) => req.model))];
      if (models.length !== 1) {
        throw new Error(`Cloudflare batches need exactly one model, got: ${models.join(", ") || "none"}`);
      }

      // The model is part of the authenticated URL, so accept only model ids.
      if (!/^@(cf|hf)\/[\w-][\w.-]*\/[\w-][\w.-]*$/.test(models[0])) {
        throw new Error(`Invalid Workers AI model id: ${models[0]} (expected @cf/<maker>/<model>)`);
      }

      // Cloudflare Workers AI queue-based API
      const response = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${this.account_id}/ai/run/${models[0]}?queueRequest=true`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${this.apiKey}`,
          },
          body: JSON.stringify({
            requests: requests.map((req) => ({
              messages: req.messages,
              external_reference: req.id,
            })),
          }),
        },
      );

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Cloudflare batch submission failed: ${response.status} ${error}`);
      }

      const data = await response.json();
      job.providerBatchId = data.result?.request_id || `cf_${job.id}`;
      job.submittedAt = Date.now();
      this.store.updateStatus(job.id, BatchJobStatus.SUBMITTED);

      return job;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.store.updateStatus(job.id, BatchJobStatus.FAILED, msg);
      throw error;
    }
  }

  async status(jobId: string): Promise<BatchJobStatus> {
    const job = this.store.getJob(jobId);
    if (!job) return BatchJobStatus.FAILED;
    return job.status;
  }

  async collect(jobId: string): Promise<BatchResult[]> {
    const job = this.store.getJob(jobId);
    if (!job) return [];
    return job.results;
  }

  async cancel(jobId: string): Promise<void> {
    this.store.updateStatus(jobId, BatchJobStatus.CANCELLING);
  }

  private hashRequests(requests: BatchRequest[]): string {
    const sorted = [...requests].sort((a, b) => a.id.localeCompare(b.id));
    const str = JSON.stringify(sorted);
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
    }
    return hash.toString(16);
  }
}

export default function cloudflareExtension(pi: ExtensionAPI) {
  const store = new BatchStore();
  const credentialResolver = new CredentialResolver();
  const registry = new CapabilityRegistry();
  const eligibility = new BatchEligibility(registry);

  let batchClient: CloudflareBatchClient | null = null;

  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("Cloudflare provider extension loaded");
    const creds = await credentialResolver.resolveForProvider("cloudflare", ctx);
    if (creds && credentialResolver.isBatchEligible(creds)) {
      const apiKey = process.env.CLOUDFLARE_API_TOKEN || "";
      const accountId = process.env.CLOUDFLARE_ACCOUNT_ID || "";
      if (apiKey && accountId) {
        batchClient = new CloudflareBatchClient(apiKey, accountId, store);
      }
    }
    await store.restore();
  });

  pi.registerTool({
    name: "cloudflare_batch_submit",
    label: "Cloudflare Batch Submit",
    description: "Submit a batch job to Cloudflare Workers AI (queue-based).",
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
        return {
          content: [{ type: "text", text: "Cloudflare batch client not available. Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID." }],
          isError: true,
        };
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
export { CloudflareAgentSDK } from './agent-sdk';
