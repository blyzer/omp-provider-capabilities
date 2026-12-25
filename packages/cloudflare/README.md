# @omp-provider-capabilities/cloudflare

Cloudflare Workers AI provider features for OMP: async batch execution via queue-based API.

## Features

- **Async Batch API**: `cloudflare_batch_submit` queues a batch (one model each); `cloudflare_batch_job` lists jobs, checks one or reads results. Cloudflare has no way to cancel a queued batch. Input follows each model's batch schema: `gpt-oss` takes no `maxTokens`, and Llama 3.3 gets the messages joined into one prompt
- **Workers AI**: Serverless model inference on Cloudflare's edge network
- **AI Gateway**: 129+ models through Cloudflare AI Gateway

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/cloudflare
```

Install from GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/cloudflare
```

Link a local checkout:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/cloudflare
```

Load the extension source for one invocation:

```sh
omp -e /path/to/omp-provider-capabilities/packages/cloudflare/src/index.ts
```

## Settings

`batch.enabled` controls the batch tools. To turn it off, use `omp plugin config set @omp-provider-capabilities/cloudflare batch.enabled false` or the plugin settings screen, and restart OMP. If you installed with `scripts/install.sh`, set `ompProviderCapabilities: {cloudflare: {batch.enabled: false}}` in `~/.omp/agent/config.yml` instead.

## License

MIT
