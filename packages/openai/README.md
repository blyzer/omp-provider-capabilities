# @omp-provider-capabilities/openai

OpenAI provider features for OMP: batch execution, server-side tools, and Agent SDK wrapper.

## Features

- **Batch API**: `/v1/batches` with 50% cost discount
- **Server-Side Tools**: Code Interpreter, Web Search, File Search
- **Agent SDK**: Wraps `@openai/agents` with direct HTTP fallback

## Installation

```bash
npm install @omp-provider-capabilities/openai @omp-provider-capabilities/core
```

## Usage

```typescript
import { OpenAIBatchClient } from "@omp-provider-capabilities/openai";

const batch = new OpenAIBatchClient({ apiKey: process.env.OPENAI_API_KEY });

// Submit batch job
const job = await batch.create({
  model: "gpt-4o",
  requests: [{ prompt: "Analyze this code..." }]
});

// Poll for results
const results = await batch.waitForCompletion(job.id);
```

## Server-Side Tools

- **Code Interpreter**: Execute code in a sandboxed environment
- **Web Search**: Real-time web search integration
- **File Search**: Search uploaded files

## Batch API

- **Endpoint**: `/v1/batches`
- **Discount**: 50% off real-time pricing
- **Status**: Stable
