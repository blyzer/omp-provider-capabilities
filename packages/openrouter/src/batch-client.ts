/** OpenRouter batch client. Requests go inline and results are paged; there are no files. */

import {
  BatchClient,
  type BatchJob,
  type BatchRequest,
  type BatchResult,
  type BatchSnapshot,
  BatchStore,
  type CreatedBatch,
  type FetchedResults,
  parseResultLine,
} from "@omp-provider-capabilities/core";

const BATCHES_URL = "https://openrouter.ai/api/v1/batches";

const STATES: Record<string, BatchSnapshot["state"]> = {
  validating: "running",
  in_progress: "running",
  finalizing: "running",
  completed: "completed",
  failed: "failed",
  expired: "expired",
  cancelling: "cancelling",
  cancelled: "cancelled",
};

export class OpenRouterBatchClient extends BatchClient {
  constructor(
    private readonly apiKey: string,
    store: BatchStore,
  ) {
    // Documented, read 2026-12-28: https://openrouter.ai/docs/guides/features/batch-api
    // The number of requests is limited by whichever provider runs the batch, so it is not checked here.
    super(store, "openrouter", { maxBytes: 200 * 1024 * 1024, singleModel: true });
  }

  protected async create(requests: BatchRequest[]): Promise<CreatedBatch> {
    // The body is read as a stream: `requests` must be the last field.
    const body = JSON.stringify({
      endpoint: "/v1/chat/completions",
      model: requests[0].model,
      requests: requests.map((request) => ({
        custom_id: request.id,
        body: { messages: request.messages, max_tokens: request.maxTokens ?? 16000 },
      })),
    });
    this.checkSize(body);
    const response = await this.http("submission", BATCHES_URL, {
      method: "POST",
      headers: { ...this.auth(), "Content-Type": "application/json" },
      body,
    });
    return { id: ((await response.json()) as { id: string }).id };
  }

  protected async retrieve(_job: BatchJob, batchId: string): Promise<BatchSnapshot> {
    const response = await this.http("status check", this.batchUrl(batchId), { headers: this.auth() });
    const batch = (await response.json()) as any;
    const state = Object.hasOwn(STATES, batch.status) ? STATES[batch.status] : undefined;
    if (!state) throw new Error(`openrouter returned an unknown batch status: ${batch.status}`);
    return { state, error: batch.error?.message };
  }

  protected async fetchResults(_job: BatchJob, batchId: string): Promise<FetchedResults> {
    const results: BatchResult[] = [];
    let cursor = "";
    do {
      const query = `limit=1000${cursor && `&cursor=${encodeURIComponent(cursor)}`}`;
      const response = await this.http("result download", `${this.batchUrl(batchId)}/results?${query}`, {
        headers: this.auth(),
      });
      const page = (await response.json()) as any;
      results.push(...(page.data ?? []).map(parseResultLine));
      const next = (page.has_more && page.next_cursor) || "";
      if (next && next === cursor) throw new Error("openrouter returned the same result page twice");
      cursor = next;
    } while (cursor);
    return { results };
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
    return { Authorization: `Bearer ${this.apiKey}` };
  }
}
