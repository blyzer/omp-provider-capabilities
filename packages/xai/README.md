# @omp-provider-capabilities/xai

xAI provider features for OMP: batch execution, agentic tools, and Agent SDK wrapper.

## Features

- **Batch API** (20% discount on listed models): `xai_batch_submit` sends a batch; `xai_batch_job` lists jobs, checks one, reads results or cancels
- **Agentic Tools** (`xai_agentic_call`): X Search, Code Execution, Collections Search (needs `collectionIds`), Image Generation, remote MCP; optional Web Search. Remote MCP tools run without approval, so list only servers you trust
- **Agent SDK**: `xAIAgentSDK` runs a tool-calling loop over the Responses API (default model `grok-4.6`)

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/xai
```

Install from GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/xai
```

Link a local checkout:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/xai
```

Load the extension source for one invocation:

```sh
omp -e /path/to/omp-provider-capabilities/packages/xai/src/index.ts
```

## Settings

`batch.enabled` controls the batch tools and `tools.enabled` the others. To turn them off, use for example `omp plugin config set @omp-provider-capabilities/xai batch.enabled false` or the plugin settings screen, and restart OMP. If you installed with `scripts/install.sh`, set `ompProviderCapabilities: {xai: {batch.enabled: false}}` in `~/.omp/agent/config.yml` instead.

## License

MIT
