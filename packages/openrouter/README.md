# @omp-provider-capabilities/openrouter

OpenRouter provider features for OMP: batch execution and server tools.

## Features

- **Batch API** (typically 50% discount): `openrouter_batch_submit` sends a batch (one model each); `openrouter_batch_job` lists jobs, checks one, reads results or cancels. The model needs a batch variant, and OpenRouter enables cancelling per organization. Cancelling a batch that OpenAI did not run loses its finished results, which are still billed
- **Server Tools** (beta, via the Responses API): Advisor, Subagent, Fusion, Web Fetch, Image Generation; optional Shell and Web Search
- **640+ Models**: Access to a wide range of models through OpenRouter

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/openrouter
```

Install from GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/openrouter
```

Link a local checkout:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/openrouter
```

Load the extension source for one invocation:

```sh
omp -e /path/to/omp-provider-capabilities/packages/openrouter/src/index.ts
```

## Settings

`batch.enabled` controls the batch tools and `tools.enabled` the others. To turn them off, use for example `omp plugin config set @omp-provider-capabilities/openrouter batch.enabled false` or the plugin settings screen, and restart OMP. If you installed with `scripts/install.sh`, set `ompProviderCapabilities: {openrouter: {batch.enabled: false}}` in `~/.omp/agent/config.yml` instead.

## License

MIT
