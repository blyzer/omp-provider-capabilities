/**
 * File-based batch client: upload a JSONL file, create a batch from it, then
 * download an output file and an error file.
 *
 * The defaults follow OpenAI, whose protocol Qwen shares. Together and Mistral
 * use the same steps with other paths and fields, so they override those parts.
 */

import {
  BatchClient,
  BatchLimits,
  BatchSnapshot,
  CreatedBatch,
  FetchedResults,
  parseJsonl,
  parseResultLine,
} from "./client.js";
import type { BatchStore } from "./persistence.js";
import type { BatchJob, BatchRequest } from "./state-machine.js";

export interface OpenAICompatibleBatchConfig {
  /** API base without `/v1`. */
  baseUrl: string;
  apiKey: string;
  completionWindow?: string;
  /** Output cap for requests without `maxTokens`. Omit to use the model's default. */
  defaultMaxTokens?: number;
  /** Body field for the output cap (default `max_tokens`). */
  maxTokensField?: "max_tokens" | "max_completion_tokens";
  limits?: BatchLimits;
}

const STATES: Record<string, BatchSnapshot["state"]> = {
  // OpenAI, Qwen; Together sends the same names in upper case.
  validating: "running",
  in_progress: "running",
  finalizing: "running",
  completed: "completed",
  failed: "failed",
  expired: "expired",
  cancelling: "cancelling",
  cancelled: "cancelled",
  // Mistral
  queued: "running",
  running: "running",
  success: "completed",
  timeout_exceeded: "expired",
  cancellation_requested: "cancelling",
};

export class OpenAICompatibleBatchClient extends BatchClient {
  constructor(
    protected readonly config: OpenAICompatibleBatchConfig,
    store: BatchStore,
    provider: string,
  ) {
    // OpenAI's limits. A provider with others passes them in `config.limits`.
    // Documented, read 2026-12-28: https://developers.openai.com/api/docs/guides/batch
    super(store, provider, { maxRequests: 50000, maxBytes: 200 * 1024 * 1024, singleModel: true, ...config.limits });
  }

  /** Path of the batch collection. */
  protected readonly batchesPath: string = "/v1/batches";
  protected readonly uploadPath: string = "/v1/files";

  protected uploadFields(): Record<string, string> {
    return { purpose: "batch" };
  }

  protected inputLine(request: BatchRequest): Record<string, unknown> {
    return {
      custom_id: request.id,
      method: "POST",
      url: "/v1/chat/completions",
      body: this.requestBody(request),
    };
  }

  protected createBody(fileId: string, _requests: BatchRequest[]): Record<string, unknown> {
    return {
      input_file_id: fileId,
      endpoint: "/v1/chat/completions",
      completion_window: this.config.completionWindow || "24h",
    };
  }

  /** Read the batch object out of the create response. */
  protected createdBatch(data: any): CreatedBatch {
    return { id: data.id };
  }

  protected resultFiles(batch: any): { output?: string | null; error?: string | null } {
    return { output: batch.output_file_id, error: batch.error_file_id };
  }

  protected batchError(batch: any): string | undefined {
    if (typeof batch.error === "string" && batch.error) return batch.error;
    const errors = Array.isArray(batch.errors) ? batch.errors : batch.errors?.data;
    return errors?.map((e: any) => (e.line == null ? e.message : `line ${e.line}: ${e.message}`)).join("; ") || undefined;
  }

  protected requestBody(request: BatchRequest): Record<string, unknown> {
    const maxTokens = request.maxTokens ?? this.config.defaultMaxTokens;
    return {
      model: request.model,
      messages: request.messages,
      ...(maxTokens && { [this.config.maxTokensField ?? "max_tokens"]: maxTokens }),
    };
  }

  protected async create(requests: BatchRequest[]): Promise<CreatedBatch> {
    const input = requests.map((request) => JSON.stringify(this.inputLine(request))).join("\n");
    this.checkSize(input);

    const form = new FormData();
    for (const [name, value] of Object.entries(this.uploadFields())) form.append(name, value);
    form.append("file", new Blob([input], { type: "application/jsonl" }), "batch_input.jsonl");
    // No Content-Type here: fetch adds it with the multipart boundary.
    const upload = await this.http("file upload", this.url(this.uploadPath), {
      method: "POST",
      headers: this.auth(),
      body: form,
    });
    const file = (await upload.json()) as { id?: string };
    if (!file.id) throw new Error(`${this.provider} accepted the batch file but returned no file id`);

    const created = await this.http("submission", this.url(this.batchesPath), {
      method: "POST",
      headers: { ...this.auth(), "Content-Type": "application/json" },
      body: JSON.stringify(this.createBody(file.id, requests)),
    });
    return this.createdBatch(await created.json());
  }

  protected async retrieve(_job: BatchJob, batchId: string): Promise<BatchSnapshot> {
    const batch = await this.getBatch(batchId);
    const status = String(batch.status).toLowerCase();
    const state = Object.hasOwn(STATES, status) ? STATES[status] : undefined;
    if (!state) throw new Error(`${this.provider} returned an unknown batch status: ${batch.status}`);
    return { state, error: this.batchError(batch) };
  }

  protected async fetchResults(_job: BatchJob, batchId: string): Promise<FetchedResults> {
    const { output, error } = this.resultFiles(await this.getBatch(batchId));
    const results = output ? await this.readResults(output) : [];
    if (!error) return { results };
    try {
      return { results: [...results, ...(await this.readResults(error))] };
    } catch (e) {
      // Without any successes there is nothing to protect, so let the caller retry.
      if (results.length === 0) throw e;
      return { results, incomplete: `Could not read the error file: ${e instanceof Error ? e.message : String(e)}` };
    }
  }

  protected async requestCancel(_job: BatchJob, batchId: string): Promise<void> {
    await this.http("cancel", this.url(`${this.batchesPath}/${encodeURIComponent(batchId)}/cancel`), {
      method: "POST",
      headers: this.auth(),
    });
  }

  private async getBatch(batchId: string): Promise<any> {
    const response = await this.http("status check", this.url(`${this.batchesPath}/${encodeURIComponent(batchId)}`), {
      headers: this.auth(),
    });
    return response.json();
  }

  private async readResults(fileId: string) {
    const response = await this.http("result download", this.url(`/v1/files/${encodeURIComponent(fileId)}/content`), {
      headers: this.auth(),
    });
    return parseJsonl(await response.text()).map(parseResultLine);
  }

  protected override account(): string {
    return `${this.config.baseUrl}\n${this.config.apiKey}`;
  }

  private url(path: string): string {
    return `${this.config.baseUrl}${path}`;
  }

  private auth(): Record<string, string> {
    return { Authorization: `Bearer ${this.config.apiKey}` };
  }
}
