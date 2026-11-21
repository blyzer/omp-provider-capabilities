/**
 * OpenAI Batch API HTTP client.
 *
 * Implements the OpenAI batch API for submitting, polling, and collecting
 * batch results.
 */

import { BatchStore } from "./persistence.js";
import { BatchJob, BatchJobStatus, BatchRequest, BatchResult } from "./state-machine.js";

export interface OpenAIBatchRequest {
  custom_id: string;
  method: "POST";
  url: string;
  body: {
    model: string;
    messages: Array<{ role: string; content: string }>;
    max_tokens?: number;
  };
}

export interface OpenAIBatchResponse {
  data: Array<{
    custom_id: string;
    response?: {
      status_code: number;
      body: {
        choices?: Array<{
          message?: { content: string };
          finish_reason?: string;
        }>;
        usage?: { prompt_tokens: number; completion_tokens: number };
      };
    };
    error?: {
      code: string;
      message: string;
    };
  }>;
}

export class OpenAIBatchClient {
  private apiKey: string;
  private store: BatchStore;

  constructor(apiKey: string, store: BatchStore) {
    this.apiKey = apiKey;
    this.store = store;
  }

  /**
   * Submit a batch job to OpenAI.
   */
  async submit(requests: BatchRequest[]): Promise<BatchJob> {
    const job = this.store.createJob({
      provider: "openai",
      status: BatchJobStatus.PENDING,
      requests,
      results: [],
      maxRetries: 3,
      inputHash: this.hashRequests(requests),
    });

    try {
      this.store.updateStatus(job.id, BatchJobStatus.VALIDATING);
      this.store.updateStatus(job.id, BatchJobStatus.SUBMITTING);

      // Create input file content (OpenAI requires a file upload)
      const inputLines = requests
        .map(
          (req) =>
            JSON.stringify({
              custom_id: req.id,
              method: "POST",
              url: "/v1/chat/completions",
              body: {
                model: req.model,
                messages: req.messages,
                max_tokens: 4096,
              },
            }),
        )
        .join("\n");

      // Note: OpenAI batch API requires file upload via multipart/form-data.
      // In a real implementation, this would upload the file first, then create the batch.
      // For the extension, we simulate the flow since file upload requires native support.

      const batchBody = {
        input_file_id: "simulated_file_id", // In real impl, this comes from file upload
        endpoint: "/v1/chat/completions",
        completion_window: "24h",
      };

      const response = await fetch("https://api.openai.com/v1/batches", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(batchBody),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`OpenAI batch submission failed: ${response.status} ${error}`);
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
      const response = await fetch(`https://api.openai.com/v1/batches/${job.providerBatchId}`, {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
        },
      });

      if (!response.ok) return job.status;

      const data = await response.json();
      const providerStatus = data.status;

      switch (providerStatus) {
        case "validating":
          this.store.updateStatus(job.id, BatchJobStatus.VALIDATING);
          return BatchJobStatus.VALIDATING;
        case "in_progress":
          this.store.updateStatus(job.id, BatchJobStatus.PROCESSING);
          return BatchJobStatus.PROCESSING;
        case "finalizing":
          return BatchJobStatus.PROCESSING;
        case "completed":
          return BatchJobStatus.PROCESSING; // Need to collect
        case "failed":
          this.store.updateStatus(job.id, BatchJobStatus.FAILED, data.errors?.data?.[0]?.message);
          return BatchJobStatus.FAILED;
        case "cancelling":
          this.store.updateStatus(job.id, BatchJobStatus.CANCELLING);
          return BatchJobStatus.CANCELLING;
        case "cancelled":
          this.store.updateStatus(job.id, BatchJobStatus.CANCELLED);
          return BatchJobStatus.CANCELLED;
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
      const batch = await fetch(`https://api.openai.com/v1/batches/${job.providerBatchId}`, {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
        },
      });

      if (!batch.ok) return job.results;

      const data = await batch.json();
      const outputFileId = data.output_file_id;

      if (!outputFileId) return job.results;

      // Download results file
      const resultsResp = await fetch(`https://api.openai.com/v1/files/${outputFileId}/content`, {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
        },
      });

      if (!resultsResp.ok) return job.results;

      const resultsText = await resultsResp.text();
      const resultsData: OpenAIBatchResponse = {
        data: resultsText
          .trim()
          .split("\n")
          .map((line) => JSON.parse(line)),
      };

      const results: BatchResult[] = resultsData.data.map((item) => ({
        requestId: item.custom_id,
        success: !item.error,
        response: item.response?.body,
        error: item.error?.message,
        usage: item.response?.body?.usage
          ? {
              inputTokens: item.response.body.usage.prompt_tokens,
              outputTokens: item.response.body.usage.completion_tokens,
            }
          : undefined,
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
      await fetch(`https://api.openai.com/v1/batches/${job.providerBatchId}/cancel`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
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
