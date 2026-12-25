# @omp-provider-capabilities/mistral

Mistral provider features for OMP: batch execution and Agents API tools.

For the **Vibe coding agent** harness (`vibe-acp`), install separately:
`@omp-provider-capabilities/mistral-vibe`.

## Features

- **Batch API** (50% discount): `mistral_batch_submit` sends a batch (one model each); `mistral_batch_job` lists jobs, checks one, reads results or cancels
- **Conversations API** (`mistral_agent_call`): Code Interpreter, Image Generation, Document Library (`libraryIds`), Connectors (`connectorIds`); optional Web Search. Calls are not stored. Connectors replace the old `mcp` flag
- **Agent SDK**: `MistralAgentSDK` runs a tool-calling loop over Chat Completions

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/mistral
```

Install from GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/mistral
```

Link a local checkout:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/mistral
```

Load the extension source for one invocation:

```sh
omp -e /path/to/omp-provider-capabilities/packages/mistral/src/index.ts
```

## Settings

`batch.enabled` controls the batch tools and `tools.enabled` the others. To turn them off, use for example `omp plugin config set @omp-provider-capabilities/mistral batch.enabled false` or the plugin settings screen, and restart OMP. If you installed with `scripts/install.sh`, set `ompProviderCapabilities: {mistral: {batch.enabled: false}}` in `~/.omp/agent/config.yml` instead.

## License

MIT
