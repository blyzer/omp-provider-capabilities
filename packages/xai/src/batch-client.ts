/**
 * xAI batch client. Input is an OpenAI-style JSONL file, but the batch itself
 * has no status field (progress is a set of counters) and results are paged.
 */

import {
  BatchClient,
  type BatchJob,
  type BatchRequest,
  type BatchResult,
  type BatchSnapshot,
  BatchStore,
  type CreatedBatch,
  type FetchedResults,
  parseUsage,
} from "@omp-provider-capabilities/core";

/** Host used throughout the batch docs. */
const BASE_URL = "https://api.grok.com/v1";

export class XaiBatchClient extends BatchClient {
  constructor(
    private readonly apiKey: string,
    store: BatchStore,
  ) {
    // Documented, read 2026-12-28. The pages give 200, 50 and 512 MB for the file; the smallest is always safe.
    // https://docs.x.ai/developers/advanced-api-usage/batch-api (also the 50,000 requests)
    // https://docs.x.ai/developers/rest-api-reference/files/upload
    // https://docs.x.ai/developers/files/managing-files
    super(store, "xai", { maxRequests: 50000, maxBytes: 50 * 1024 * 1024 });
  }

  protected async create(requests: BatchRequest[]): Promise<CreatedBatch> {
    const input = requests
      .map((request) =>
        JSON.stringify({
          custom_id: request.id,
          method: "POST",
          url: "/v1/chat/completions",
          body: {
            model: request.model,
            messages: request.messages,
            max_completion_tokens: request.maxTokens ?? 16000,
          },
        }),
      )
      .join("\n");
    this.checkSize(input);

    const form = new FormData();
    form.append("file", new Blob([input], { type: "application/jsonl" }), "batch_input.jsonl");
    const upload = await this.http("file upload", `${BASE_URL}/files`, {
      method: "POST",
      headers: this.auth(),
      body: form,
    });
    const file = (await upload.json()) as { id?: string };
    if (!file.id) throw new Error("xai accepted the batch file but returned no file id");

    const created = await this.http("submission", `${BASE_URL}/batches`, {
      method: "POST",
      headers: { ...this.auth(), "Content-Type": "application/json" },
      body: JSON.stringify({ name: `omp-${file.id}`, input_file_id: file.id }),
    });
    return { id: ((await created.json()) as { batch_id: string }).batch_id };
  }

  protected async retrieve(job: BatchJob, batchId: string): Promise<BatchSnapshot> {
    const response = await this.http("status check", this.batchUrl(batchId), { headers: this.auth() });
    const batch = (await response.json()) as any;
    // xAI cancels the whole batch when a line is invalid or a model is unsupported.
    if (batch.cancel_by_xai_message) return { state: "failed", error: batch.cancel_by_xai_message };
    if (batch.cancel_time) return { state: "cancelled" };
    const { num_requests = 0, num_pending = 0 } = batch.state ?? {};
    // The file loads in the background, so no pending requests can also mean "not loaded yet".
    const done = num_requests >= job.requests.length && num_pending === 0;
    return { state: done ? "completed" : "running" };
  }

  protected async fetchResults(_job: BatchJob, batchId: string): Promise<FetchedResults> {
    const results: BatchResult[] = [];
    let token = "";
    do {
      const query = `limit=1000${token && `&pagination_token=${encodeURIComponent(token)}`}`;
      const response = await this.http("result download", `${this.batchUrl(batchId)}/results?${query}`, {
        headers: this.auth(),
      });
      const page = (await response.json()) as any;
      for (const item of page.results ?? []) results.push(parseXaiResult(item));
      const next = page.pagination_token || "";
      if (next && next === token) throw new Error("xai returned the same result page twice");
      token = next;
    } while (token);
    return { results };
  }

  protected async requestCancel(_job: BatchJob, batchId: string): Promise<void> {
    await this.http("cancel", `${this.batchUrl(batchId)}:cancel`, { method: "POST", headers: this.auth() });
  }

  protected override account(): string {
    return this.apiKey;
  }

  private batchUrl(batchId: string): string {
    return `${BASE_URL}/batches/${encodeURIComponent(batchId)}`;
  }

  private auth(): Record<string, string> {
    return { Authorization: `Bearer ${this.apiKey}` };
  }
}

function parseXaiResult(item: any): BatchResult {
  const completion = item.batch_result?.response?.chat_get_completion;
  if (completion) {
    return { requestId: item.batch_request_id, success: true, response: completion, usage: parseUsage(completion.usage) };
  }
  const error = item.batch_result?.error ?? item.error_message;
  return {
    requestId: item.batch_request_id,
    success: false,
    error: typeof error === "string" ? error : error ? JSON.stringify(error) : "Request failed",
  };
}
