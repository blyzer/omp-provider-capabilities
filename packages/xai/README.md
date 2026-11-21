# @omp-provider-capabilities/xai

xAI provider features for OMP: batch execution, agentic tools, and Agent SDK wrapper.

## Features

- **Batch API**: `/v1/batches` with 20% cost discount (OpenAI-compatible)
- **Agentic Tools**: Web Search, X Search, Code Execution, Collections Search
- **Agent SDK**: Wraps `@xai-official/sdk` with direct HTTP fallback

## Installation

```bash
npm install @omp-provider-capabilities/xai @omp-provider-capabilities/core
```

## Usage

```typescript
import { xAIBatchClient } from "@omp-provider-capabilities/xai";

const batch = new xAIBatchClient({ apiKey: process.env.XAI_API_KEY });

// Submit batch job
const job = await batch.create({
  model: "grok-3",
  requests: [{ prompt: "Search and summarize..." }]
});

// Poll for results
const results = await batch.waitForCompletion(job.id);
```

## Agentic Tools

- **Web Search**: Real-time web search via Responses API
- **X Search**: Search X (Twitter) content
- **Code Execution**: Execute code in sandboxed environment
- **Collections Search**: Search X collections

## Batch API

- **Endpoint**: `/v1/batches` (file upload + JSONL)
- **Discount**: 20% off real-time pricing
- **Status**: Stable
