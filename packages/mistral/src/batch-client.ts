/** Mistral batch client: JSONL upload, then a job on `/v1/batch/jobs`. */

import { type BatchRequest, BatchStore, OpenAICompatibleBatchClient } from "@omp-provider-capabilities/core";

export class MistralBatchClient extends OpenAICompatibleBatchClient {
  protected override readonly batchesPath = "/v1/batch/jobs";

  constructor(apiKey: string, store: BatchStore) {
    super(
      {
        baseUrl: "https://api.mistral.ai",
        apiKey,
        limits: { maxRequests: 1_000_000, maxBytes: 512 * 1024 * 1024 },
      },
      store,
      "mistral",
    );
  }

  protected override inputLine(request: BatchRequest): Record<string, unknown> {
    // The model belongs to the job, not to the request.
    const { model: _model, ...body } = this.requestBody(request);
    return { custom_id: request.id, body };
  }

  protected override createBody(fileId: string, requests: BatchRequest[]): Record<string, unknown> {
    return { model: requests[0].model, input_files: [fileId], endpoint: "/v1/chat/completions" };
  }

  protected override resultFiles(job: any) {
    return { output: job.output_file, error: job.error_file };
  }
}
