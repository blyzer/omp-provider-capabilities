/**
 * Anthropic Message Batches HTTP client.
 *
 * Implements the Anthropic batch API for submitting, polling, and collecting
 * message batch results.
 */

import { BatchStore } from "./persistence.js";
import { BatchJob, BatchJobStatus, BatchRequest, BatchResult } from "./state-machine.js";

export interface AnthropicBatchSubmitRequest {
  requests: Array<{
    custom_id: string;
    params: {
      model: string;
      messages: Array<{ role: string; content: string }>;
      max_tokens: number;
    };
  }>;
}

export interface AnthropicBatchResponse {
  data: Array<{
    custom_id: string;
    error?: {
      code: string;
      message: string;
    };
    result?: {
      type: string;
      response: unknown;
    };
  }>;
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
            messages: req.messages,
            max_tokens: 4096,
          },
        })),
      };

      const response = await fetch("https://api.anthropic.com/v1/message_batches", {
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
        `https://api.anthropic.com/v1/message_batches/${job.providerBatchId}`,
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
          // Need to collect results
          return BatchJobStatus.PROCESSING;
        case "cancel_requested":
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
        `https://api.anthropic.com/v1/message_batches/${job.providerBatchId}/results`,
        {
          headers: {
            "x-api-key": this.apiKey,
            "anthropic-version": "2023-06-01",
          },
        },
      );

      if (!response.ok) return job.results;

      const data: AnthropicBatchResponse = await response.json();
      const results: BatchResult[] = data.data.map((item) => ({
        requestId: item.custom_id,
        success: !item.error,
        response: item.result?.response,
        error: item.error?.message,
      }));

      this.store.addResults(jobId, results);

      const hasErrors = results.some((r) => !r.success);
      if (hasErrors) {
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
      await fetch(`https://api.anthropic.com/v1/message_batches/${job.providerBatchId}/cancel`, {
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
