# @omp-provider-capabilities/cloudflare

Cloudflare Workers AI provider features for OMP: async batch execution via queue-based API.

## Features

- **Async Batch API**: Queue-based async execution (`queueRequest: true` + poll)
- **Workers AI**: Serverless model inference on Cloudflare's edge network
- **AI Gateway**: 129+ models through Cloudflare AI Gateway

## Installation

```bash
npm install @omp-provider-capabilities/cloudflare @omp-provider-capabilities/core
```

## Usage

```typescript
import { CloudflareBatchClient } from "@omp-provider-capabilities/cloudflare";

const batch = new CloudflareBatchClient({ apiToken: process.env.CLOUDFLARE_API_TOKEN });

// Submit async batch job
const job = await batch.create({
  model: "@cf/meta/llama-3.3-70b-instruct",
  requests: [{ prompt: "Analyze this..." }]
});

// Poll for results
const results = await batch.waitForCompletion(job.id);
```

## Async Batch API

- **Protocol**: Queue-based async (beta)
- **Status**: Beta
