/** OpenAI Batch API client: JSONL upload, `/v1/batches`, output and error files. */

import { BatchStore, OpenAICompatibleBatchClient } from "@omp-provider-capabilities/core";

export class OpenAIBatchClient extends OpenAICompatibleBatchClient {
  constructor(apiKey: string, store: BatchStore) {
    super(
      {
        baseUrl: "https://api.openai.com",
        apiKey,
        // Reasoning models reject `max_tokens`; the cap includes reasoning.
        maxTokensField: "max_completion_tokens",
        defaultMaxTokens: 16000,
      },
      store,
      "openai",
    );
  }
}
