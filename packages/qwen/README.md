# @omp-provider-capabilities/qwen

Qwen (Alibaba/Dashscope) provider features for OMP: batch execution via OpenAI-compatible API.

## Features

- **Batch API**: `/v1/batches` with 50% cost discount (OpenAI-compatible)
- **256K Context**: Extended context window for batch jobs
- **Dashscope Integration**: Native support for Alibaba Cloud's Dashscope platform

## Installation

```bash
npm install @omp-provider-capabilities/qwen @omp-provider-capabilities/core
```

## Usage

```typescript
import { QwenBatchClient } from "@omp-provider-capabilities/qwen";

const batch = new QwenBatchClient({ apiKey: process.env.QWEN_API_KEY });

// Submit batch job
const job = await batch.create({
  model: "qwen-max",
  requests: [{ prompt: "Analyze this document..." }]
});

// Poll for results
const results = await batch.waitForCompletion(job.id);
```

## Batch API

- **Endpoint**: `/v1/batches` (OpenAI-compatible)
- **Discount**: 50% off real-time pricing
- **Context Window**: 256K tokens
- **Status**: Stable
