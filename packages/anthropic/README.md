# @omp-provider-capabilities/anthropic

Anthropic provider features for OMP: batch execution, direct HTTP tools, and Agent SDK wrapper.

## Features

- **Batch API**: `/v1/message_batches` with 50% cost discount
- **Direct HTTP Tools**: Advisor Tool, Tool Search, Programmatic Tools
- **Agent SDK**: Wraps `@anthropic-ai/claude-agent-sdk` with direct HTTP fallback

## Installation

```bash
npm install @omp-provider-capabilities/anthropic @omp-provider-capabilities/core
```

## Usage

```typescript
import { AnthropicBatchClient } from "@omp-provider-capabilities/anthropic";

const batch = new AnthropicBatchClient({ apiKey: process.env.ANTHROPIC_API_KEY });

// Submit batch job
const job = await batch.create({
  model: "claude-sonnet-4-20250514",
  requests: [{ message: "Summarize this document..." }]
});

// Poll for results
const results = await batch.waitForCompletion(job.id);
```

## Batch API

- **Endpoint**: `/v1/message_batches`
- **Discount**: 50% off real-time pricing
- **Status**: Stable
