/**
 * Batch tools shared by the provider extensions: `<provider>_batch_submit` and
 * `<provider>_batch_job` (list, status, results, cancel).
 */

import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";
import type { BatchClient } from "./client.js";
import type { BatchStore } from "./persistence.js";
import { BatchJob, BatchJobStatus, BatchRequest, BatchResult } from "./state-machine.js";

export interface BatchToolOptions {
  /** Tool name prefix; also the provider id stored on jobs. */
  provider: string;
  label: string;
  /** What submitting does, plus provider rules such as one model per batch. */
  description: string;
  /** Shown when there is no client, normally naming the missing variable. */
  unavailable: string;
  store: BatchStore;
  /** Read on each call: clients are created at session start. */
  getClient: () => BatchClient | null;
}

/** Text returned per call. Larger result sets are paged with `offset`. */
const PAGE_CHARS = 40000;

/** Generated text of a response, whichever API shape the provider returned. */
export function resultText(response: any): string | undefined {
  const joinText = (parts: any[]) =>
    parts
      .filter((part) => typeof part?.text === "string")
      .map((part) => part.text)
      .join("");
  const content = response?.choices?.[0]?.message?.content ?? response?.content;
  if (typeof content === "string") return content || undefined;
  if (Array.isArray(content)) return joinText(content) || undefined;
  if (Array.isArray(response?.output)) {
    return joinText(response.output.flatMap((item: any) => item?.content ?? [])) || undefined;
  }
  return typeof response?.response === "string" ? response.response || undefined : undefined;
}

function describeResult(result: BatchResult): Record<string, unknown> {
  if (!result.success) return { id: result.requestId, error: result.error ?? "Request failed" };
  const text = resultText(result.response);
  const stop = (result.response as any)?.choices?.[0]?.finish_reason ?? (result.response as any)?.stop_reason;
  return {
    id: result.requestId,
    // Without text (tool calls, refusals, a spent token cap) show the whole response.
    ...(text === undefined ? { response: result.response } : { text }),
    ...((stop === "length" || stop === "max_tokens") && { truncated: true }),
  };
}

function describeJob(job: BatchJob): string {
  const parts = [`${job.id}: ${job.status}`, `${job.requests.length} requests`];
  if (job.providerBatchId) parts.push(`provider id ${job.providerBatchId}`);
  if (job.results.length > 0) {
    parts.push(`${job.results.filter((r) => r.success).length} of ${job.results.length} succeeded`);
  } else if (job.resultsReady && job.status !== BatchJobStatus.FAILED) {
    parts.push("results ready to read");
  }
  if (job.error) parts.push(`error: ${job.error}`);
  if (job.warning) parts.push(`warning: ${job.warning}`);
  return parts.join(", ");
}

function pageResults(job: BatchJob, offset: number): string {
  const lines: string[] = [];
  let size = 0;
  let next = offset;
  for (; next < job.results.length; next++) {
    const line = JSON.stringify(describeResult(job.results[next]));
    if (lines.length > 0 && size + line.length > PAGE_CHARS) break;
    // One huge result must not flood the context; the store file has all of it.
    lines.push(line.length > PAGE_CHARS ? `${line.slice(0, PAGE_CHARS)}... [cut]` : line);
    size += line.length;
  }
  if (next < job.results.length) {
    lines.push(`Showing results ${offset + 1}-${next} of ${job.results.length}. Call again with offset ${next}.`);
  }
  return lines.join("\n");
}

export function registerBatchTools(pi: ExtensionAPI, options: BatchToolOptions): void {
  const { provider, label, store } = options;
  const z = pi.zod;
  const reply = (text: string, details?: unknown) => ({ content: [{ type: "text", text }], details });
  const fail = (text: string) => ({ content: [{ type: "text", text }], isError: true });

  pi.registerTool({
    name: `${provider}_batch_submit`,
    label: `${label} Batch Submit`,
    description: `${options.description} Runs asynchronously: read the outcome later with ${provider}_batch_job.`,
    parameters: z.object({
      requests: z
        .array(
          z.object({
            id: z.string().describe("Unique request ID"),
            model: z.string().describe("Model name"),
            messages: z
              .array(
                z.object({
                  role: z.enum(["system", "user", "assistant"]).describe("Message role"),
                  content: z.string().describe("Message content"),
                }),
              )
              .describe("Messages"),
            maxTokens: z.number().int().positive().optional().describe("Max output tokens, usually including reasoning"),
          }),
        )
        .describe("Batch requests"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const { requests } = params as { requests: BatchRequest[] };
      const client = options.getClient();
      if (!client) return fail(options.unavailable);
      try {
        const job = await client.submit(requests);
        return reply(`Batch submitted: ${describeJob(job)}`, { job });
      } catch (error) {
        return fail(`Batch submit failed: ${error instanceof Error ? error.message : String(error)}`);
      } finally {
        // Save now: the provider bills the batch even if this session ends abruptly.
        await store.save();
      }
    },
  });

  pi.registerTool({
    name: `${provider}_batch_job`,
    label: `${label} Batch Job`,
    description: `List ${label} batch jobs, check one, read its results, or cancel it. Batches can take up to 24 hours; do not poll in a tight loop.`,
    parameters: z.object({
      action: z.enum(["list", "status", "results", "cancel"]).describe("What to do"),
      jobId: z.string().optional().describe(`Job id from ${provider}_batch_submit; required except for list`),
      offset: z.number().int().min(0).optional().describe("First result to return, for long result sets"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const { action, jobId, offset } = params as { action: string; jobId?: string; offset?: number };
      // Pick up jobs saved by other sessions.
      await store.restore();
      if (action === "list") {
        const jobs = store.listJobs().filter((job) => job.provider === provider);
        return reply(jobs.map(describeJob).join("\n") || `No ${label} batch jobs.`);
      }
      if (!jobId) return fail(`jobId is required for ${action}`);
      const client = options.getClient();
      if (!client) return fail(options.unavailable);
      try {
        if (action === "cancel") {
          await client.cancel(jobId);
        } else if (action === "results") {
          await client.collect(jobId);
        } else {
          await client.status(jobId);
        }
        const job = store.getJob(jobId)!;
        const summary = describeJob(job);
        if (action !== "results") return reply(summary);
        if (job.results.length === 0) return reply(job.error ? summary : `${summary}. No results yet.`);
        return reply([summary, pageResults(job, offset ?? 0)].filter(Boolean).join("\n"));
      } catch (error) {
        return fail(`Batch ${action} failed: ${error instanceof Error ? error.message : String(error)}`);
      } finally {
        await store.save();
      }
    },
  });
}
