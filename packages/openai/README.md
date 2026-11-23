# @omp-provider-capabilities/openai

OpenAI provider features for OMP: batch execution, server-side tools, and Agent SDK wrapper.

## Features

- **Batch API**: `/v1/batches` with 50% cost discount
- **Server-Side Tools**: Code Interpreter, Web Search, File Search
- **Agent SDK**: Wraps `@openai/agents` with direct HTTP fallback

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

## License

MIT
