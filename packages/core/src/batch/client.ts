/**
 * Provider-independent batch lifecycle.
 *
 * Every maker has its own batch protocol. Subclasses translate the wire format;
 * this class owns validation, state transitions and result bookkeeping.
 */

import { randomUUID, scrypt } from "node:crypto";
import type { BatchStore } from "./persistence.js";
import { BatchJob, BatchJobStatus, BatchRequest, BatchResult } from "./state-machine.js";

/**
 * Limits checked before anything is sent. Each client states where its limits
 * come from: *documented* means the provider's own pages, with the date they were read.
 */
export interface BatchLimits {
  maxRequests?: number;
  /** Size of the serialized input. */
  maxBytes?: number;
  /** Longest request id the provider accepts. */
  maxIdLength?: number;
  /** What the provider accepts as a request id. */
  idPattern?: RegExp;
  /** The provider runs one model per batch. */
  singleModel?: boolean;
}

/** Provider state of a batch, reduced to what the lifecycle needs. */
export interface BatchSnapshot {
  state: "running" | "cancelling" | "completed" | "failed" | "expired" | "cancelled";
  /** Why the batch failed, was cancelled or expired. */
  error?: string;
  /** Set when the status call already carries the results. */
  results?: BatchResult[];
}

export interface FetchedResults {
  results: BatchResult[];
  /** Why some results are missing. Collecting again retries the download. */
  incomplete?: string;
}

export interface CreatedBatch {
  id: string;
  warning?: string;
}

const TERMINAL = new Set([
  BatchJobStatus.COMPLETED,
  BatchJobStatus.PARTIALLY_COMPLETED,
  BatchJobStatus.FAILED,
  BatchJobStatus.CANCELLED,
  BatchJobStatus.EXPIRED,
]);

/**
 * The request that creates a batch was sent, but its outcome is not known: the
 * provider may have created the batch, and may bill it.
 */
export class UnclearSubmissionError extends Error {
  /** The local job that holds the submission open, and the token that names it. */
  jobId?: string;
  submissionToken?: string;

  constructor(provider: string, reason: string) {
    super(
      `${reason}. ${provider} may have created the batch anyway, and may bill it. ` +
        `Check the ${provider} dashboard before submitting it again`,
    );
    this.name = "UnclearSubmissionError";
  }
}

/** Failures before the request goes out, so no batch can exist. A reset connection is not one of them. */
const NOT_SENT = new Set([
  "ECONNREFUSED",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ENETUNREACH",
  "EHOSTUNREACH",
  "EAFNOSUPPORT",
  "ERR_PROXY_TUNNEL",
  // The certificate is checked before anything is sent.
  "DEPTH_ZERO_SELF_SIGNED_CERT",
  "SELF_SIGNED_CERT_IN_CHAIN",
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
  "UNABLE_TO_GET_ISSUER_CERT",
  "UNABLE_TO_GET_ISSUER_CERT_LOCALLY",
  "CERT_NOT_YET_VALID",
  "CERT_HAS_EXPIRED",
  "ERR_TLS_CERT_ALTNAME_INVALID",
]);

export abstract class BatchClient {
  constructor(
    protected readonly store: BatchStore,
    readonly provider: string,
    protected readonly limits: BatchLimits = {},
  ) {}

  /**
   * What tells this account from another one of the same provider, such as the
   * key or account id. Only its fingerprint is stored.
   */
  protected account(): string {
    return "";
  }

  /** Send the batch and return the provider's batch id. */
  protected abstract create(requests: BatchRequest[]): Promise<CreatedBatch>;
  /** Read the current provider state. */
  protected abstract retrieve(job: BatchJob, batchId: string): Promise<BatchSnapshot>;
  /** Download results of a batch that has ended. */
  protected abstract fetchResults(job: BatchJob, batchId: string): Promise<FetchedResults>;
  /** Ask the provider to stop the batch. */
  protected abstract requestCancel(job: BatchJob, batchId: string): Promise<void>;

  /**
   * Submit a batch. Throws when the input is invalid or the provider rejects it, and
   * throws `UnclearSubmissionError` when the batch may exist although no id came back.
   *
   * `token` names this submission. Repeating it returns the job it made, or throws
   * `UnclearSubmissionError` while that job's outcome is unknown; nothing is sent
   * again. Without a token, requests identical to an unknown outcome are refused
   * the same way. A new token sends them as a separate batch.
   */
  async submit(requests: BatchRequest[], token?: string): Promise<BatchJob> {
    const job = {
      provider: this.provider,
      account: await fingerprint(this.provider, this.account()),
      submissionToken: token || randomUUID(),
      status: BatchJobStatus.PENDING,
      requests,
      results: [],
      maxRetries: 3,
      inputHash: hashRequests(requests),
    };

    try {
      this.validate(requests);
    } catch (error) {
      const { id } = this.store.createJob(job);
      this.store.updateStatus(id, BatchJobStatus.VALIDATING);
      this.store.updateStatus(id, BatchJobStatus.FAILED, error instanceof Error ? error.message : String(error));
      throw error;
    }

    // On disk before anything is sent, or nothing is sent.
    let reserved: { job: BatchJob; existing: boolean };
    try {
      reserved = await this.store.reserve({ ...job, status: BatchJobStatus.SUBMITTING }, (saved) => {
        if (saved.provider !== job.provider || (saved.account ?? job.account) !== job.account) return false;
        const unknown = saved.status === BatchJobStatus.SUBMITTING && !saved.providerBatchId;
        if (!token) return unknown && saved.inputHash === job.inputHash;
        // A refused submission created nothing, so its token is free again.
        const refused = saved.status === BatchJobStatus.FAILED && !saved.providerBatchId;
        return saved.submissionToken === token && !refused;
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`Nothing was sent: the submission could not be recorded in ${this.store.path} (${reason})`);
    }

    const { id, submissionToken, inputHash, status, providerBatchId } = reserved.job;
    if (reserved.existing) {
      if (inputHash !== job.inputHash) {
        throw new Error(`Submission token ${submissionToken} was already used for different requests (job ${id})`);
      }
      if (status !== BatchJobStatus.SUBMITTING || providerBatchId) return reserved.job;
      const unknown = new UnclearSubmissionError(this.provider, `Job ${id} already sent these requests and has no reply`);
      throw Object.assign(unknown, { jobId: id, submissionToken });
    }

    try {
      const { id: created, warning } = await this.create(requests);
      if (!created) {
        throw new UnclearSubmissionError(this.provider, `${this.provider} replied without a batch id`);
      }
      this.store.updateJob(id, { providerBatchId: created, warning, submittedAt: Date.now() });
      this.store.updateStatus(id, BatchJobStatus.SUBMITTED);
      return this.store.getJob(id)!;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      // An unclear outcome is not a failure: the job stays SUBMITTING, without a batch id.
      if (error instanceof UnclearSubmissionError) {
        this.store.updateJob(id, { warning: message });
        Object.assign(error, { jobId: id, submissionToken });
      } else this.store.updateStatus(id, BatchJobStatus.FAILED, message);
      throw error;
    }
  }

  /**
   * Refresh and return the job status. Throws when the provider cannot be read.
   *
   * A finished batch stays PROCESSING, with `resultsReady` set, until `collect()`
   * has read the results and knows whether every request succeeded.
   */
  async status(jobId: string): Promise<BatchJobStatus> {
    const job = this.getOwnJob(jobId);
    if (job.resultsReady || TERMINAL.has(job.status)) return job.status;

    const snapshot = await this.retrieve(job, this.batchId(job));
    if (snapshot.state === "cancelling") {
      this.store.updateStatus(jobId, BatchJobStatus.CANCELLING);
      return this.store.getJob(jobId)!.status;
    }
    // Refused while a cancel is pending, which keeps the job CANCELLING.
    this.store.updateStatus(jobId, BatchJobStatus.PROCESSING);
    if (snapshot.state === "running") return this.store.getJob(jobId)!.status;

    if (snapshot.results) this.saveResults(jobId, snapshot.results, snapshot.state);
    this.store.updateJob(jobId, { resultsReady: true });
    if (snapshot.state === "failed") {
      this.store.updateStatus(jobId, BatchJobStatus.FAILED, snapshot.error ?? "The provider reported a failed batch");
    } else if (snapshot.state === "expired") {
      this.store.updateStatus(jobId, BatchJobStatus.EXPIRED, snapshot.error);
    } else if (snapshot.state === "cancelled") {
      this.store.updateStatus(jobId, BatchJobStatus.CANCELLED, snapshot.error);
    }
    return this.store.getJob(jobId)!.status;
  }

  /**
   * Return the results, downloading them once the batch has ended. Empty while
   * it is still running. Cancelled and expired batches can have partial results.
   */
  async collect(jobId: string): Promise<BatchResult[]> {
    await this.status(jobId);
    let job = this.getOwnJob(jobId);
    if (!job.resultsReady) return job.results;

    if (job.results.length === 0 || job.resultsIncomplete) {
      let fetched: FetchedResults;
      try {
        fetched = await this.fetchResults(job, this.batchId(job));
      } catch (error) {
        // A failed retry must not hide the results that were already saved.
        if (job.results.length === 0) throw error;
        return job.results;
      }
      const { results, incomplete } = fetched;
      this.saveResults(jobId, results, job.status === BatchJobStatus.FAILED ? "failed" : "completed", incomplete);
      if (incomplete || job.resultsIncomplete) {
        this.store.updateJob(jobId, { resultsIncomplete: Boolean(incomplete), warning: incomplete });
      }
      job = this.getOwnJob(jobId);
    }
    this.store.updateStatus(
      jobId,
      job.results.every((r) => r.success) ? BatchJobStatus.COMPLETED : BatchJobStatus.PARTIALLY_COMPLETED,
    );
    return job.results;
  }

  /** Ask the provider to cancel. The batch keeps running until it confirms. */
  async cancel(jobId: string): Promise<void> {
    const job = this.getOwnJob(jobId);
    if (job.resultsReady || TERMINAL.has(job.status)) {
      throw new Error(`Batch ${jobId} has already ended (${job.status})`);
    }
    await this.requestCancel(job, this.batchId(job));
    this.store.updateStatus(jobId, BatchJobStatus.CANCELLING);
  }

  /** Reject input over the provider's size limit before uploading it. */
  protected checkSize(input: string): void {
    const { maxBytes } = this.limits;
    if (maxBytes && Buffer.byteLength(input) > maxBytes) {
      throw new Error(`${this.provider} batches are limited to ${maxBytes / 1024 / 1024} MB of input; split the batch`);
    }
  }

  /**
   * Authenticated request that throws with the provider's message on failure.
   * The action `submission` is the request that creates the batch.
   */
  protected async http(action: string, url: string, init: RequestInit): Promise<Response> {
    if (action === "submission") return this.httpSubmission(url, init);
    const response = await fetch(url, init);
    if (!response.ok) {
      const body = (await response.text()).slice(0, 1000);
      throw new Error(`${this.provider} batch ${action} failed: ${response.status} ${body}`);
    }
    return response;
  }

  /** Create the batch, separating a refusal from a reply that leaves the outcome open. */
  private async httpSubmission(url: string, init: RequestInit): Promise<Response> {
    const failed = `${this.provider} batch submission failed`;
    new Headers(init.headers); // Throws on an invalid key, which is a plain failure: nothing is sent.
    let response: Response;
    let body: string;
    try {
      response = await fetch(url, init);
      // A refusal stays a refusal when its message cannot be read.
      body = isRefusal(response) ? await response.text().catch(() => "") : await response.text();
    } catch (error) {
      const reason = `${failed}: ${error instanceof Error ? error.message : String(error)}`;
      if (NOT_SENT.has((error as { code?: string } | null)?.code ?? "")) throw new Error(reason);
      throw new UnclearSubmissionError(this.provider, reason);
    }
    if (!response.ok) {
      const reason = `${failed}: ${response.status} ${body.slice(0, 1000)}`;
      throw isRefusal(response) ? new Error(reason) : new UnclearSubmissionError(this.provider, reason);
    }
    if (!isJsonObject(body)) {
      throw new UnclearSubmissionError(this.provider, `${failed}: unreadable reply: ${body.slice(0, 1000)}`);
    }
    return new Response(body, { status: response.status, headers: { "Content-Type": "application/json" } });
  }

  private validate(requests: BatchRequest[]): void {
    const { maxRequests, maxIdLength, idPattern, singleModel } = this.limits;
    if (requests.length === 0) throw new Error("A batch needs at least one request");
    if (maxRequests && requests.length > maxRequests) {
      throw new Error(`${this.provider} batches are limited to ${maxRequests} requests, got ${requests.length}`);
    }
    const ids = new Set<string>();
    for (const { id } of requests) {
      if (!id) throw new Error("Every batch request needs an id");
      if (ids.has(id)) throw new Error(`Duplicate batch request id: ${id}`);
      if (maxIdLength && id.length > maxIdLength) {
        throw new Error(`${this.provider} request ids are limited to ${maxIdLength} characters: ${id}`);
      }
      if (idPattern && !idPattern.test(id)) {
        throw new Error(`${this.provider} request ids must match ${idPattern}: ${id}`);
      }
      ids.add(id);
    }
    const models = [...new Set(requests.map((r) => r.model))];
    if (singleModel && models.length !== 1) {
      throw new Error(`${this.provider} batches need exactly one model, got: ${models.join(", ")}`);
    }
  }

  private getOwnJob(jobId: string): BatchJob {
    const job = this.store.getJob(jobId);
    if (!job) throw new Error(`Unknown batch job: ${jobId}`);
    if (job.provider !== this.provider) {
      throw new Error(`Batch job ${jobId} belongs to ${job.provider}, not ${this.provider}`);
    }
    return job;
  }

  private batchId(job: BatchJob): string {
    if (!job.providerBatchId) {
      throw new Error(
        `Batch job ${job.id} has no ${this.provider} batch id: it is still being submitted, or no reply with an id arrived. ` +
          `Check the ${this.provider} dashboard before submitting it again`,
      );
    }
    return job.providerBatchId;
  }

  /** Store results, adding a failure for each request the provider left out. */
  private saveResults(
    jobId: string,
    results: BatchResult[],
    state: BatchSnapshot["state"],
    missingReason = "The provider returned no result for this request",
  ): void {
    const requests = this.getOwnJob(jobId).requests;
    const seen = new Set(results.map((r) => r.requestId));
    const missing: BatchResult[] =
      state === "failed" && results.length === 0
        ? [] // Nothing ran; the job error says why.
        : requests
            .filter((r) => !seen.has(r.id))
            .map((r) => ({ requestId: r.id, success: false, error: missingReason }));
    // Request order, so page offsets stay valid when a retry downloads again.
    const order = new Map(requests.map((r, i) => [r.id, i]));
    const position = (r: BatchResult) => order.get(r.requestId) ?? requests.length;
    this.store.addResults(jobId, [...results, ...missing].sort((a, b) => position(a) - position(b)));
  }
}

/** Token usage from either the Chat Completions or the Responses/Messages naming. */
export function parseUsage(usage: any): BatchResult["usage"] {
  if (!usage) return undefined;
  return {
    inputTokens: usage.prompt_tokens ?? usage.input_tokens ?? 0,
    outputTokens: usage.completion_tokens ?? usage.output_tokens ?? 0,
  };
}

/**
 * The provider read the request and turned it down. 408 only says that it stopped
 * waiting, and after a redirect the status belongs to another request.
 */
function isRefusal({ status, redirected }: Response): boolean {
  return status >= 400 && status < 500 && status !== 408 && !redirected;
}

function isJsonObject(text: string): boolean {
  try {
    const value = JSON.parse(text);
    return typeof value === "object" && value !== null;
  } catch {
    return false;
  }
}

function errorText(error: any): string | undefined {
  if (!error) return undefined;
  if (typeof error === "string") return error;
  return error.message ?? error.error_message ?? error.code ?? JSON.stringify(error);
}

/**
 * Parse one OpenAI-style result: `{custom_id, response: {status_code, body}, error}`.
 * Failed requests report through `error`, or through an error body that some
 * providers send as a JSON string. An error body is a failure whatever its status.
 * OpenRouter also documents an error on the choice, beside the part already written:
 * https://openrouter.ai/docs/api/reference/errors-and-debugging
 */
export function parseResultLine(line: any): BatchResult {
  const status = line.response?.status_code;
  const body = line.response?.body;
  let detail = body;
  if (typeof body === "string") {
    try {
      detail = JSON.parse(body);
    } catch {
      // Plain text.
    }
  }
  const bodyError = detail?.error ?? detail?.choices?.[0]?.error;
  const success =
    !line.error && body != null && !bodyError && (status === undefined || (status >= 200 && status < 300));
  if (success) {
    return { requestId: line.custom_id, success, response: body, usage: parseUsage(body.usage) };
  }
  return {
    requestId: line.custom_id,
    success,
    response: body ?? undefined,
    error:
      errorText(line.error) ??
      errorText(bodyError ?? detail) ??
      (status === undefined ? "Request failed" : `Request failed with status ${status}`),
  };
}

/** Parse a JSONL document, ignoring blank lines. */
export function parseJsonl(text: string): any[] {
  return text
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => JSON.parse(line));
}

/**
 * Tells one account from another in the store without holding its key. A slow
 * derivation, so that the stored value is no shortcut to guessing the key.
 */
function fingerprint(provider: string, account: string): Promise<string> {
  const salt = `omp-batch-account:${provider}`;
  const cacheKey = `${salt}\n${account}`;
  let cached = fingerprints.get(cacheKey);
  if (!cached) {
    cached = new Promise((resolve, reject) =>
      scrypt(account, salt, 8, (error, key) => (error ? reject(error) : resolve(key.toString("hex")))),
    );
    fingerprints.set(cacheKey, cached);
  }
  return cached;
}

/** One derivation per account and process. */
const fingerprints = new Map<string, Promise<string>>();

/** Hash requests for deduplication. */
function hashRequests(requests: BatchRequest[]): string {
  const sorted = [...requests].sort((a, b) => a.id.localeCompare(b.id));
  const str = JSON.stringify(sorted);
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  return (hash >>> 0).toString(16);
}
