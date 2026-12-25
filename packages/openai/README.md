# @omp-provider-capabilities/openai

OpenAI provider features for OMP: batch execution, server-side tools, and Agent SDK wrapper.

## Features

- **Batch API** (50% discount): `openai_batch_submit` sends a batch (one model each); `openai_batch_job` lists jobs, checks one, reads results or cancels
- **Server-Side Tools** (`openai_server_side_call`): Code Interpreter, File Search, Image Generation, remote MCP; optional hosted Shell and Web Search. Remote MCP tools run without approval, so list only servers you trust
- **Agent SDK**: `OpenAIAgentSDK` runs a tool-calling loop over the Responses API (default model `gpt-6.1-sol`)

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/openai
```

Install from GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/openai
```

Link a local checkout:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/openai
```

Load the extension source for one invocation:

```sh
omp -e /path/to/omp-provider-capabilities/packages/openai/src/index.ts
```

## Settings

`batch.enabled` controls the batch tools and `tools.enabled` the others. To turn them off, use for example `omp plugin config set @omp-provider-capabilities/openai batch.enabled false` or the plugin settings screen, and restart OMP. If you installed with `scripts/install.sh`, set `ompProviderCapabilities: {openai: {batch.enabled: false}}` in `~/.omp/agent/config.yml` instead.

## License

MIT
