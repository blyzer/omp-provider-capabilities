/**
 * Anthropic Message Batches HTTP client.
 *
 * Implements the Anthropic batch API for submitting, polling, and collecting
 * message batch results.
 */

import { type AnthropicMessage, DEFAULT_MAX_TOKENS, splitSystemMessages } from "./direct-http.js";
import { BatchStore, BatchJob, BatchJobStatus, BatchRequest, BatchResult } from "@omp-provider-capabilities/core";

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

export class AnthropicBatchClient {
  private apiKey: string;
  private store: BatchStore;

  constructor(apiKey: string, store: BatchStore) {
    this.apiKey = apiKey;
    this.store = store;
  }

  /**
   * Submit a batch job to Anthropic.
   */
  async submit(requests: BatchRequest[]): Promise<BatchJob> {
    const job = this.store.createJob({
      provider: "anthropic",
      status: BatchJobStatus.PENDING,
      requests,
      results: [],
      maxRetries: 3,
      inputHash: this.hashRequests(requests),
    });

    try {
      this.store.updateStatus(job.id, BatchJobStatus.VALIDATING);
      this.store.updateStatus(job.id, BatchJobStatus.SUBMITTING);

      const body: AnthropicBatchSubmitRequest = {
        requests: requests.map((req) => ({
          custom_id: req.id,
          params: {
            model: req.model,
            ...splitSystemMessages(req.messages),
            max_tokens: DEFAULT_MAX_TOKENS,
          },
        })),
      };

      const response = await fetch("https://api.anthropic.com/v1/messages/batches", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": this.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Anthropic batch submission failed: ${response.status} ${error}`);
      }

      const data = await response.json();
      job.providerBatchId = data.id;
      job.submittedAt = Date.now();
      this.store.updateStatus(job.id, BatchJobStatus.SUBMITTED);

      return job;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.store.updateStatus(job.id, BatchJobStatus.FAILED, msg);
      throw error;
    }
  }

  /**
   * Poll the status of a submitted batch.
   */
  async status(jobId: string): Promise<BatchJobStatus> {
    const job = this.store.getJob(jobId);
    if (!job || !job.providerBatchId) {
      return job?.status ?? BatchJobStatus.FAILED;
    }

    try {
      const response = await fetch(
        `https://api.anthropic.com/v1/messages/batches/${job.providerBatchId}`,
        {
          headers: {
            "x-api-key": this.apiKey,
            "anthropic-version": "2023-06-01",
          },
        },
      );

      if (!response.ok) return job.status;

      const data = await response.json();
      const providerStatus = data.processing_status;

      switch (providerStatus) {
        case "in_progress":
          this.store.updateStatus(job.id, BatchJobStatus.PROCESSING);
          return BatchJobStatus.PROCESSING;
        case "ended":
          // A cancelled batch also reports "ended"; its partial results stay collectable.
          if (job.status === BatchJobStatus.CANCELLING) {
            this.store.updateStatus(job.id, BatchJobStatus.CANCELLED);
          } else {
            // Not complete until collect() has read the results.
            this.store.updateStatus(job.id, BatchJobStatus.PROCESSING);
          }
          return job.status;
        case "canceling":
          this.store.updateStatus(job.id, BatchJobStatus.CANCELLING);
          return BatchJobStatus.CANCELLING;
        default:
          return job.status;
      }
    } catch {
      return job.status;
    }
  }

  /**
   * Collect results from a completed batch.
   */
  async collect(jobId: string): Promise<BatchResult[]> {
    const job = this.store.getJob(jobId);
    if (!job || !job.providerBatchId) return [];

    try {
      const response = await fetch(
        `https://api.anthropic.com/v1/messages/batches/${job.providerBatchId}/results`,
        {
          headers: {
            "x-api-key": this.apiKey,
            "anthropic-version": "2023-06-01",
          },
        },
      );

      if (!response.ok) return job.results;

      const results = parseBatchResults(await response.text());

      this.store.addResults(jobId, results);

      const hasErrors = results.some((r) => !r.success);
      // The state machine only completes a job that has been processing.
      if (job.status === BatchJobStatus.SUBMITTED) {
        this.store.updateStatus(jobId, BatchJobStatus.PROCESSING);
      }
      if (job.status === BatchJobStatus.CANCELLING) {
        this.store.updateStatus(jobId, BatchJobStatus.CANCELLED);
      } else if (hasErrors) {
        this.store.updateStatus(jobId, BatchJobStatus.PARTIALLY_COMPLETED);
      } else {
        this.store.updateStatus(jobId, BatchJobStatus.COMPLETED);
      }

      return results;
    } catch {
      return job.results;
    }
  }

  /**
   * Cancel a batch job.
   */
  async cancel(jobId: string): Promise<void> {
    const job = this.store.getJob(jobId);
    if (!job || !job.providerBatchId) return;

    try {
      await fetch(`https://api.anthropic.com/v1/messages/batches/${job.providerBatchId}/cancel`, {
        method: "POST",
        headers: {
          "x-api-key": this.apiKey,
          "anthropic-version": "2023-06-01",
        },
      });

      this.store.updateStatus(jobId, BatchJobStatus.CANCELLING);
    } catch {
      // Ignore cancel errors
    }
  }

  /** Hash requests for deduplication. */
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
