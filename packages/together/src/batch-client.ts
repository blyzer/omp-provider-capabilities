/** Together AI batch client. Same steps as OpenAI, with its own upload and create shapes. */

import { type BatchRequest, BatchStore, OpenAICompatibleBatchClient } from "@omp-provider-capabilities/core";

export class TogetherBatchClient extends OpenAICompatibleBatchClient {
  protected override readonly uploadPath = "/v1/files/upload";

  constructor(apiKey: string, store: BatchStore) {
    super(
      {
        baseUrl: "https://api.together.ai",
        apiKey,
        // Documented, read 2026-12-28. Size, 50,000 requests and one model:
        // https://docs.together.ai/docs/batch-inference
        // Id length: https://docs.together.ai/docs/inference/batch/tutorial
        limits: { maxBytes: 100 * 1024 * 1024, maxIdLength: 64 },
      },
      store,
      "together",
    );
  }

  protected override uploadFields(): Record<string, string> {
    return { purpose: "batch-api", file_name: "batch_input.jsonl" };
  }

  protected override inputLine(request: BatchRequest): Record<string, unknown> {
    return { custom_id: request.id, body: this.requestBody(request) };
  }

  protected override createBody(fileId: string): Record<string, unknown> {
    return { input_file_id: fileId, endpoint: "/v1/chat/completions" };
  }

  protected override createdBatch(data: any) {
    return { id: data.job?.id, warning: data.warning || undefined };
  }
}
