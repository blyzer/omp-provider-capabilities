# @omp-provider-capabilities/mistral

Mistral provider features for OMP: batch execution, Agents API, and Agent SDK wrapper.

## Features

- **Batch API**: `/v1/batches` with 50% cost discount (OpenAI-compatible)
- **Agents API**: Code Execution, Web Search, Image Generation, MCP integration
- **Agent SDK**: Wraps `@mistralai/mistralai` with direct HTTP fallback

## Installation

```bash
npm install @omp-provider-capabilities/mistral @omp-provider-capabilities/core
```

## Usage

```typescript
import { MistralBatchClient } from "@omp-provider-capabilities/mistral";

const batch = new MistralBatchClient({ apiKey: process.env.MISTRAL_API_KEY });

// Submit batch job
const job = await batch.create({
  model: "mistral-large-latest",
  requests: [{ prompt: "Analyze this..." }]
});

// Poll for results
const results = await batch.waitForCompletion(job.id);
```

## Agents API

- **Code Execution**: Run code in sandboxed environment
- **Web Search**: Real-time web search
- **Image Generation**: Generate images via API
- **MCP**: Model Context Protocol integration

## Batch API

- **Endpoint**: `/v1/batches` (OpenAI-compatible)
- **Discount**: 50% off real-time pricing
- **Status**: Stable
