/**
 * Batch tools shared by the provider extensions: `<provider>_batch_submit` and
 * `<provider>_batch_job` (list, status, results, cancel).
 */

import { t } from "../locale.js";
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";
import { type BatchClient, UnclearSubmissionError } from "./client.js";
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
    // Reasoning items also carry text, which is not part of the answer.
    const answer = response.output.filter((item: any) => item?.type !== "reasoning");
    return joinText(answer.flatMap((item: any) => item?.content ?? [])) || undefined;
  }
  return typeof response?.response === "string" ? response.response || undefined : undefined;
}

const NORMAL_STOPS = new Set(["stop", "eos", "end_turn", "stop_sequence", "tool_calls", "function_call", "tool_use"]);
const TRUNCATED_STOPS = new Set(["length", "max_tokens", "max_output_tokens", "model_length", "model_context_window_exceeded"]);

interface DescribedResult {
  /** Fields that say how to read the body. */
  flags: Record<string, unknown>;
  key: "text" | "response" | "error";
  body: unknown;
}

function describeResult(result: BatchResult): DescribedResult {
  if (!result.success) return { flags: {}, key: "error", body: result.error ?? "Request failed" };
  const response = result.response as any;
  const stop = response?.choices?.[0]?.finish_reason ?? response?.stop_reason ?? response?.incomplete_details?.reason;
  if (stop === "refusal") {
    // Any text is a fragment that must not be used as an answer.
    const reason = response.stop_details?.explanation ?? response.stop_details?.category;
    return { flags: {}, key: "error", body: `The model refused this request${reason ? `: ${reason}` : ""}` };
  }
  const flags = TRUNCATED_STOPS.has(stop)
    ? { truncated: true }
    : stop && !NORMAL_STOPS.has(stop)
      ? { stopReason: stop }
      : {};
  const text = resultText(response);
  // Without text (tool calls, a spent token cap) show the whole response.
  return text === undefined ? { flags, key: "response", body: response } : { flags, key: "text", body: text };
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

function pageResults(job: BatchJob, offset: number, textOffset: number): string {
  const total = job.results.length;
  const lines: string[] = [];
  let size = 0;
  let next = offset;
  for (; next < total; next++) {
    const result = job.results[next];
    const { flags, key, body } = describeResult(result);
    const line = JSON.stringify({ id: result.requestId, ...flags, [key]: body });
    if (lines.length === 0 && (textOffset > 0 || line.length > PAGE_CHARS)) {
      // Too long for one reply: return this result alone, in parts.
      const full = typeof body === "string" ? body : JSON.stringify(body);
      const end = textOffset + PAGE_CHARS;
      lines.push(JSON.stringify({ id: result.requestId, ...flags, [key]: full.slice(textOffset, end) }));
      if (end < full.length) {
        lines.push(
          `Showing characters ${textOffset + 1}-${end} of ${full.length} of this result. Call again with offset ${next} and textOffset ${end}.`,
        );
        return lines.join("\n");
      }
      next++;
      break;
    }
    if (size + line.length > PAGE_CHARS) break;
    lines.push(line);
    size += line.length;
  }
  if (next < total) lines.push(`Showing results ${offset + 1}-${next} of ${total}. Call again with offset ${next}.`);
  return lines.join("\n");
}

export function registerBatchTools(pi: ExtensionAPI, options: BatchToolOptions): void {
  const { provider, label, store } = options;
  const z = pi.zod;
  const reply = (text: string, details?: unknown) => ({ content: [{ type: "text", text }], details });
  const fail = (text: string) => ({ content: [{ type: "text", text }], isError: true });
  /** Save, and return a note for the reply when that failed. */
  const save = async () =>
    (await store.save())
      ? ""
      : `\nWarning: this could not be saved to ${store.path}. Note the provider id; the job will be unknown after this session.`;

  pi.registerTool({
    name: `${provider}_batch_submit`,
    label: t("batchSubmit", { name: label }),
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
      submissionToken: z
        .string()
        .optional()
        .describe(
          "Names this submission. To retry one, pass the token it returned: nothing is billed twice. " +
            "A new token sends a separate, separately billed batch",
        ),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const { requests, submissionToken } = params as { requests: BatchRequest[]; submissionToken?: string };
      const client = options.getClient();
      if (!client) return fail(options.unavailable);
      try {
        await store.restore();
        const known = new Set(store.listJobs().map((job) => job.id));
        const job = await client.submit(requests, submissionToken);
        // Save now: the provider bills the batch even if this session ends abruptly.
        const verb = known.has(job.id) ? "Already submitted, nothing was sent" : "Batch submitted";
        const token = `\nSubmission token: ${job.submissionToken}`;
        return reply(`${verb}: ${describeJob(job)}${token}${await save()}`, { job });
      } catch (error) {
        const saved = await store.save();
        const message = error instanceof Error ? error.message : String(error);
        if (!(error instanceof UnclearSubmissionError)) return fail(`Batch submit failed: ${message}`);
        const lost = saved ? "" : `\nWarning: this could not be saved to ${store.path}, so later sessions will not know about it.`;
        const { jobId, submissionToken: token } = error;
        const retry =
          `\nJob ${jobId}, submission token ${token}. Retrying with this token sends nothing. ` +
          "Only if the dashboard shows no batch, submit again with a token not used before.";
        return {
          ...fail(`Batch submit outcome unknown: ${message}${retry}${lost}`),
          details: { outcome: "outcome_unknown", jobId, submissionToken: token },
        };
      }
    },
  });

  pi.registerTool({
    name: `${provider}_batch_job`,
    label: t("batchJob", { name: label }),
    description: `List ${label} batch jobs, check one, read its results, or cancel it. Batches can take up to 24 hours; do not poll in a tight loop.`,
    parameters: z.object({
      action: z.enum(["list", "status", "results", "cancel"]).describe("What to do"),
      jobId: z.string().optional().describe(`Job id from ${provider}_batch_submit; required except for list`),
      offset: z.number().int().min(0).optional().describe("First result to return, for long result sets"),
      textOffset: z.number().int().min(0).optional().describe("First character to return of one very long result"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const { action, jobId, offset, textOffset } = params as {
        action: string;
        jobId?: string;
        offset?: number;
        textOffset?: number;
      };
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
        const summary = describeJob(job) + (await save());
        if (action !== "results") return reply(summary);
        if (job.results.length === 0) return reply(job.error ? summary : `${summary}. No results yet.`);
        return reply([summary, pageResults(job, offset ?? 0, textOffset ?? 0)].filter(Boolean).join("\n"));
      } catch (error) {
        await store.save();
        return fail(`Batch ${action} failed: ${error instanceof Error ? error.message : String(error)}`);
      }
    },
  });
}
