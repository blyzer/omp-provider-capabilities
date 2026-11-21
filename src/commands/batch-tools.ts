/**
 * Batch management tools for LLM invocation.
 */

import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { CapabilityRegistry, ProviderId } from "../providers/capabilities.js";
import { BatchStore } from "../batch/persistence.js";
import { BatchEligibility } from "../batch/eligibility.js";
import { BatchRequest } from "../batch/state-machine.js";
import { CredentialResolver } from "../credentials/resolver.js";
import { AnthropicBatchClient } from "../batch/anthropic.js";
import { OpenAIBatchClient } from "../batch/openai.js";
import { BatchJobStatus, BatchResult } from "../batch/state-machine.js";

export interface BatchToolsDeps {
  capabilityRegistry: CapabilityRegistry;
  batchStore: BatchStore;
  eligibility: BatchEligibility;
  credentialResolver: CredentialResolver;
  getAnthropicClient: () => AnthropicBatchClient | null;
  getOpenAIClient: () => OpenAIBatchClient | null;
}

export function registerBatchTools(pi: ExtensionAPI, deps: BatchToolsDeps) {
  const z = pi.zod;

  // batch_submit tool
  pi.registerTool({
    name: "batch_submit",
    label: "Batch Submit",
    description: "Submit a batch of requests to a provider's batch API (Anthropic or OpenAI)",
    parameters: z.object({
      provider: z.enum(["anthropic", "openai"]).describe("Provider to submit to"),
      model: z.string().describe("Model ID for the requests"),
      requests: z
        .array(
          z.object({
            id: z.string().describe("Unique request ID"),
            messages: z
              .array(
                z.object({
                  role: z.enum(["system", "user", "assistant"]).describe("Message role"),
                  content: z.string().describe("Message content"),
                }),
              )
              .describe("Messages for this request"),
          }),
        )
        .describe("Array of independent requests to batch"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as { provider: string; model: string; requests: Array<{ id: string; messages: Array<{ role: string; content: string }> }> };
      const { provider, model, requests } = p;

      // Check eligibility
      const providerId = provider as ProviderId;
      const enrichedRequests: BatchRequest[] = requests.map((r) => ({ ...r, model }));
      const result = deps.eligibility.evaluate(providerId, enrichedRequests);
      if (!result.eligible) {
        return {
          content: [{ type: "text", text: `Batch not eligible:\n${result.reasons.join("\n")}` }],
          isError: true,
        };
      }

      // Submit to appropriate provider
      if (provider === "anthropic") {
        const client = deps.getAnthropicClient();
        if (!client) {
          return {
            content: [{ type: "text", text: "Anthropic batch client not available. Check API key configuration." }],
            isError: true,
          };
        }
        const job = await client.submit(enrichedRequests);
        return {
          content: [
            {
              type: "text",
              text: `Batch submitted successfully.\nJob ID: ${job.id}\nProvider Batch ID: ${job.providerBatchId}\nStatus: ${job.status}\nRequests: ${job.requests.length}`,
            },
          ],
          details: { jobId: job.id, providerBatchId: job.providerBatchId },
        };
      } else if (provider === "openai") {
        const client = deps.getOpenAIClient();
        if (!client) {
          return {
            content: [{ type: "text", text: "OpenAI batch client not available. Check API key configuration." }],
            isError: true,
          };
        }
        const job = await client.submit(enrichedRequests);
        return {
          content: [
            {
              type: "text",
              text: `Batch submitted successfully.\nJob ID: ${job.id}\nProvider Batch ID: ${job.providerBatchId}\nStatus: ${job.status}\nRequests: ${job.requests.length}`,
            },
          ],
          details: { jobId: job.id, providerBatchId: job.providerBatchId },
        };
      }

      return {
        content: [{ type: "text", text: `Unknown provider: ${provider}` }],
        isError: true,
      };
    },
  });

  // batch_list tool
  pi.registerTool({
    name: "batch_list",
    label: "Batch List",
    description: "List all batch jobs, optionally filtered by status",
    parameters: z.object({
      status: z
        .enum([
          "pending",
          "validating",
          "submitting",
          "submitted",
          "processing",
          "completed",
          "partially_completed",
          "failed",
          "cancelling",
          "cancelled",
          "expired",
        ])
        .optional()
        .describe("Filter by status"),
    }),
    async execute(_toolCallId, params) {
      const p = params as { status?: string };
      const status = p.status as BatchJobStatus | undefined;
      const jobs = deps.batchStore.listJobs(status);

      if (jobs.length === 0) {
        return { content: [{ type: "text", text: "No batch jobs found." }] };
      }

      const lines = jobs.map((j) => {
        const resultCount = j.results.length;
        return `- ${j.id}: ${j.provider} | ${j.status} | ${j.requests.length} reqs | ${resultCount} results`;
      });

      return {
        content: [{ type: "text", text: `Batch Jobs (${jobs.length}):\n${lines.join("\n")}` }],
        details: { jobs },
      };
    },
  });

  // batch_status tool
  pi.registerTool({
    name: "batch_status",
    label: "Batch Status",
    description: "Get the status of a specific batch job",
    parameters: z.object({
      jobId: z.string().describe("Batch job ID"),
    }),
    async execute(_toolCallId, params) {
      const p = params as { jobId: string };
      const job = deps.batchStore.getJob(p.jobId);
      if (!job) {
        return {
          content: [{ type: "text", text: `Job not found: ${p.jobId}` }],
          isError: true,
        };
      }

      const lines = [
        `Job: ${job.id}`,
        `Provider: ${job.provider}`,
        `Status: ${job.status}`,
        `Requests: ${job.requests.length}`,
        `Results: ${job.results.length}`,
        `Created: ${new Date(job.createdAt).toISOString()}`,
        job.submittedAt ? `Submitted: ${new Date(job.submittedAt).toISOString()}` : "",
        job.completedAt ? `Completed: ${new Date(job.completedAt).toISOString()}` : "",
        job.providerBatchId ? `Provider Batch ID: ${job.providerBatchId}` : "",
        job.error ? `Error: ${job.error}` : "",
      ].filter(Boolean);

      return {
        content: [{ type: "text", text: lines.join("\n") }],
        details: { job },
      };
    },
  });

  // batch_collect tool
  pi.registerTool({
    name: "batch_collect",
    label: "Batch Collect",
    description: "Collect results from a completed batch job",
    parameters: z.object({
      jobId: z.string().describe("Batch job ID"),
      provider: z.enum(["anthropic", "openai"]).describe("Provider"),
    }),
    async execute(_toolCallId, params) {
      const p = params as { jobId: string; provider: string };
      const job = deps.batchStore.getJob(p.jobId);
      if (!job) {
        return {
          content: [{ type: "text", text: `Job not found: ${p.jobId}` }],
          isError: true,
        };
      }

      let client: any;
      if (p.provider === "anthropic") {
        client = deps.getAnthropicClient();
      } else {
        client = deps.getOpenAIClient();
      }

      if (!client) {
        return {
          content: [{ type: "text", text: `Client not available for ${p.provider}` }],
          isError: true,
        };
      }

      const results: BatchResult[] = await client.collect(p.jobId);
      const successCount = results.filter((r: BatchResult) => r.success).length;
      const errorCount = results.filter((r: BatchResult) => !r.success).length;

      const lines = [
        `Collected ${results.length} results for ${p.jobId}`,
        `Success: ${successCount}`,
        `Errors: ${errorCount}`,
      ];

      if (errorCount > 0) {
        const errors = results
          .filter((r: BatchResult) => !r.success)
          .map((r: BatchResult) => `  - ${r.requestId}: ${r.error}`)
          .join("\n");
        lines.push(`Errors:\n${errors}`);
      }

      return {
        content: [{ type: "text", text: lines.join("\n") }],
        details: { results },
      };
    },
  });

  // batch_cancel tool
  pi.registerTool({
    name: "batch_cancel",
    label: "Batch Cancel",
    description: "Cancel a running batch job",
    parameters: z.object({
      jobId: z.string().describe("Batch job ID"),
      provider: z.enum(["anthropic", "openai"]).describe("Provider"),
    }),
    async execute(_toolCallId, params) {
      const p = params as { jobId: string; provider: string };
      const job = deps.batchStore.getJob(p.jobId);
      if (!job) {
        return {
          content: [{ type: "text", text: `Job not found: ${p.jobId}` }],
          isError: true,
        };
      }

      let client: any;
      if (p.provider === "anthropic") {
        client = deps.getAnthropicClient();
      } else {
        client = deps.getOpenAIClient();
      }

      if (!client) {
        return {
          content: [{ type: "text", text: `Client not available for ${p.provider}` }],
          isError: true,
        };
      }

      await client.cancel(p.jobId);
      return {
        content: [{ type: "text", text: `Cancellation requested for ${p.jobId}` }],
      };
    },
  });
}
