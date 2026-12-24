# @omp-provider-capabilities/xai

xAI provider features for OMP: batch execution, agentic tools, and Agent SDK wrapper.

## Features

- **Batch API**: `/v1/batches` with 20% cost discount (OpenAI-compatible)
- **Agentic Tools** (`xai_agentic_call`): X Search, Code Execution, Collections Search (needs `collectionIds`), Image Generation, remote MCP; optional Web Search. Remote MCP tools run without approval, so list only servers you trust
- **Agent SDK**: Wraps `@xai-official/sdk` with direct HTTP fallback (default model `grok-4.6`)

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

## License

MIT
