# @omp-provider-capabilities/openrouter

OpenRouter provider features for OMP: batch execution and server tools.

## Features

- **Batch API**: `/v1/batches` with 50% cost discount (OpenAI-compatible, multi-endpoint)
- **Server Tools**: Shell, Web Search (beta)
- **640+ Models**: Access to a wide range of models through OpenRouter

## Installation

```bash
npm install @omp-provider-capabilities/openrouter @omp-provider-capabilities/core
```

## Usage

```typescript
import { OpenRouterBatchClient } from "@omp-provider-capabilities/openrouter";

const batch = new OpenRouterBatchClient({ apiKey: process.env.OPENROUTER_API_KEY });

// Submit batch job
const job = await batch.create({
  model: "anthropic/claude-sonnet-4",
  requests: [{ prompt: "Analyze this..." }]
});

// Poll for results
const results = await batch.waitForCompletion(job.id);
```

## Server Tools

- **Shell**: Execute shell commands (beta)
- **Web Search**: Real-time web search (beta)

## Batch API

- **Endpoint**: `/v1/batches` (multi-endpoint support)
- **Discount**: 50% off real-time pricing
- **Status**: Stable
