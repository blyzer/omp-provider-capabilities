/**
 * Anthropic Message Batches HTTP client.
 *
 * Implements the Anthropic batch API for submitting, polling, and collecting
 * message batch results.
 */

import { type AnthropicMessage, DEFAULT_MAX_TOKENS, splitSystemMessages } from "./direct-http.js";
import {
  BatchClient,
  type BatchJob,
  BatchJobStatus,
  type BatchRequest,
  type BatchResult,
  type BatchSnapshot,
  BatchStore,
  type CreatedBatch,
  type FetchedResults,
} from "@omp-provider-capabilities/core";

export interface AnthropicBatchSubmitRequest {
  requests: Array<{
    custom_id: string;
    params: {
      model: string;
      system?: string;
      messages: AnthropicMessage[];
      max_tokens: number;
    };
  }>;
}

/** One line of the JSONL results stream. */
export interface AnthropicBatchResultLine {
  custom_id: string;
  result: {
    type: "succeeded" | "errored" | "canceled" | "expired";
    message?: { usage?: { input_tokens?: number; output_tokens?: number } };
    error?: { error?: { type?: string; message?: string } };
  };
}

/** Parse the JSONL body of `GET /v1/messages/batches/{id}/results`. */
export function parseBatchResults(body: string): BatchResult[] {
  return body
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => {
      const { custom_id, result } = JSON.parse(line) as AnthropicBatchResultLine;
      const success = result.type === "succeeded";
      const usage = result.message?.usage;
      return {
        requestId: custom_id,
        success,
        response: result.message,
        error: success ? undefined : (result.error?.error?.message ?? `Request ${result.type}`),
        usage: usage
          ? { inputTokens: usage.input_tokens ?? 0, outputTokens: usage.output_tokens ?? 0 }
          : undefined,
      };
    });
}

const BATCHES_URL = "https://api.anthropic.com/v1/messages/batches";

export class AnthropicBatchClient extends BatchClient {
  constructor(
    private readonly apiKey: string,
    store: BatchStore,
  ) {
    // Documented, read 2026-12-28.
    // Requests and size: https://platform.claude.com/docs/en/build-with-claude/batch-processing
    // Ids: https://platform.claude.com/docs/en/api/messages/batches/create
    super(store, "anthropic", {
      maxRequests: 100000,
      maxBytes: 256 * 1024 * 1024,
      idPattern: /^[a-zA-Z0-9_-]{1,64}$/,
    });
  }

  protected async create(requests: BatchRequest[]): Promise<CreatedBatch> {
    const payload: AnthropicBatchSubmitRequest = {
      requests: requests.map((request) => ({
        custom_id: request.id,
        params: {
          model: request.model,
          ...splitSystemMessages(request.messages),
          max_tokens: request.maxTokens ?? DEFAULT_MAX_TOKENS,
        },
      })),
    };
    const body = JSON.stringify(payload);
    this.checkSize(body);
    const response = await this.http("submission", BATCHES_URL, {
      method: "POST",
      headers: { ...this.auth(), "Content-Type": "application/json" },
      body,
    });
    return { id: ((await response.json()) as { id: string }).id };
  }

  protected async retrieve(job: BatchJob, batchId: string): Promise<BatchSnapshot> {
    const response = await this.http("status check", this.batchUrl(batchId), { headers: this.auth() });
    const batch = (await response.json()) as { processing_status: string; cancel_initiated_at?: string | null };
    switch (batch.processing_status) {
      case "in_progress":
        return { state: "running" };
      case "canceling":
        return { state: "cancelling" };
      case "ended":
        // A cancelled batch also reports "ended"; its partial results stay readable.
        return {
          state: batch.cancel_initiated_at || job.status === BatchJobStatus.CANCELLING ? "cancelled" : "completed",
        };
      default:
        throw new Error(`anthropic returned an unknown batch status: ${batch.processing_status}`);
    }
  }

  protected async fetchResults(_job: BatchJob, batchId: string): Promise<FetchedResults> {
    const response = await this.http("result download", `${this.batchUrl(batchId)}/results`, { headers: this.auth() });
    return { results: parseBatchResults(await response.text()) };
  }

  protected async requestCancel(_job: BatchJob, batchId: string): Promise<void> {
    await this.http("cancel", `${this.batchUrl(batchId)}/cancel`, { method: "POST", headers: this.auth() });
  }

  protected override account(): string {
    return this.apiKey;
  }

  private batchUrl(batchId: string): string {
    return `${BATCHES_URL}/${encodeURIComponent(batchId)}`;
  }

  private auth(): Record<string, string> {
    return { "x-api-key": this.apiKey, "anthropic-version": "2023-06-01" };
  }
}
