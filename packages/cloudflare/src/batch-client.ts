/**
 * Cloudflare Workers AI batch client. Submitting and polling are both a POST to
 * the model's run URL with `queueRequest=true`; there is no cancel endpoint.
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

export class CloudflareBatchClient extends BatchClient {
  constructor(
    private readonly apiKey: string,
    private readonly accountId: string,
    store: BatchStore,
  ) {
    // Size: documented, read 2026-12-28: https://developers.cloudflare.com/workers-ai/features/batch-api/
    // One model: the model is part of the address that a batch is sent to.
    super(store, "cloudflare", { maxBytes: 10 * 1024 * 1024, singleModel: true });
  }

  protected override account(): string {
    return this.accountId;
  }

  protected async create(requests: BatchRequest[]): Promise<CreatedBatch> {
    const body = JSON.stringify({
      requests: requests.map((request) => ({ ...modelInput(request), external_reference: request.id })),
    });
    this.checkSize(body);
    const data = await this.run("submission", requests[0].model, body);
    return { id: data.result?.request_id };
  }

  protected async retrieve(job: BatchJob, batchId: string): Promise<BatchSnapshot> {
    const data = await this.run("status check", job.requests[0].model, JSON.stringify({ request_id: batchId }));
    const { status, responses, results } = data.result ?? {};
    // A finished batch has no status. The docs call the list `responses`; gpt-oss batches return `results`.
    const items = responses ?? results;
    if (Array.isArray(items)) {
      return { state: "completed", results: items.map((item) => parseCloudflareResult(item, job.requests)) };
    }
    if (status === "queued" || status === "running") return { state: "running" };
    throw new Error(`cloudflare returned an unexpected batch response: ${JSON.stringify(data).slice(0, 1000)}`);
  }

  protected async fetchResults(): Promise<FetchedResults> {
    return { results: [] }; // They arrive with the status.
  }

  protected async requestCancel(): Promise<void> {
    throw new Error("Cloudflare Workers AI cannot cancel a queued batch");
  }

  private async run(action: string, model: string, body: string): Promise<any> {
    // The model is part of the authenticated URL, so accept only model ids.
    if (!/^@(cf|hf)\/[\w-][\w.-]*\/[\w-][\w.-]*$/.test(model)) {
      throw new Error(`Invalid Workers AI model id: ${model} (expected @cf/<maker>/<model>)`);
    }
    const response = await this.http(
      action,
      `https://api.cloudflare.com/client/v4/accounts/${this.accountId}/ai/run/${model}?queueRequest=true`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
        body,
      },
    );
    return response.json();
  }
}

/** Batch input differs by model; see each model's batch input schema in the Workers AI docs. */
function modelInput({ model, messages, maxTokens }: BatchRequest): Record<string, unknown> {
  if (model.startsWith("@cf/openai/gpt-oss-")) {
    if (maxTokens) throw new Error(`${model} batches do not accept maxTokens`);
    return { input: messages };
  }
  // Llama models stop after 256 tokens unless told otherwise.
  const max_tokens = maxTokens ?? (model.startsWith("@cf/meta/llama-") ? 4096 : 16000);
  if (model.startsWith("@cf/meta/llama-3.3-")) {
    return { prompt: llamaPrompt(messages), max_tokens };
  }
  return { messages, max_tokens };
}

/**
 * Llama 3.3 batches only take a prompt, and the model gets it as it is. Without
 * the markers of its chat format it continues the text instead of answering.
 */
function llamaPrompt(messages: BatchRequest["messages"]): string {
  const turn = (role: string, content: string) => `<|start_header_id|>${role}<|end_header_id|>\n\n${content}`;
  return messages.map((m) => `${turn(m.role, removeMarkers(m.content).trim())}<|eot_id|>`).join("") + turn("assistant", "");
}

const LLAMA_MARKERS = ["begin_of_text", "end_of_text", "start_header_id", "end_header_id", "eot_id", "eom_id"].map(
  (name) => [...`<|${name}|>`],
);

/**
 * Remove chat markers from a message, which could start a turn of their own.
 * Taking one out can join the text around it into another, so this checks the
 * text kept so far instead of replacing once. It reads the message only once,
 * because repeating a replacement can take minutes on long nested input.
 */
function removeMarkers(content: string): string {
  if (!content.includes("<|")) return content;
  const kept: string[] = [];
  for (const char of content) {
    kept.push(char);
    if (char !== ">" || kept.at(-2) !== "|") continue;
    const marker = LLAMA_MARKERS.find((m) => m.every((c, i) => kept[kept.length - m.length + i] === c));
    if (marker) kept.length -= marker.length;
  }
  return kept.join("");
}

function parseCloudflareResult(item: any, requests: BatchRequest[]): BatchResult {
  // The position of the request is `id` next to `responses` and `index` next to `results`.
  // Not every model echoes external_reference.
  const position = item.id ?? item.index;
  const requestId = item.external_reference ?? requests[position]?.id ?? String(position);
  if (item.success) {
    // An answer that is valid JSON, such as "9", arrives parsed in `response`. The text itself is in `choices`.
    const text = item.result?.choices?.[0]?.text;
    const response = typeof text === "string" ? { ...item.result, response: text } : item.result;
    return { requestId, success: true, response, usage: parseUsage(item.result?.usage) };
  }
  // The shape of a failed item is undocumented, so keep all of it.
  return { requestId, success: false, response: item, error: `Request failed: ${JSON.stringify(item).slice(0, 500)}` };
}
