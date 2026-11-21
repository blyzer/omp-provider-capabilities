# @omp-provider-capabilities/together

Together AI provider features for OMP: batch execution via OpenAI-compatible API.

## Features

- **Batch API**: `/v1/batches` with 50% cost discount (OpenAI-compatible)
- **Model Aggregation**: Access to a wide range of open-source models

## Installation

```bash
npm install @omp-provider-capabilities/together @omp-provider-capabilities/core
```

## Usage

```typescript
import { TogetherBatchClient } from "@omp-provider-capabilities/together";

const batch = new TogetherBatchClient({ apiKey: process.env.TOGETHER_API_KEY });

// Submit batch job
const job = await batch.create({
  model: "meta-llama/Llama-3.3-70B-Instruct-Turbo",
  requests: [{ prompt: "Analyze this..." }]
});

// Poll for results
const results = await batch.waitForCompletion(job.id);
```

## Batch API

- **Endpoint**: `/v1/batches` (OpenAI-compatible)
- **Discount**: 50% off real-time pricing
- **Status**: Stable
