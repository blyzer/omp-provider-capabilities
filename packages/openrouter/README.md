# @omp-provider-capabilities/openrouter

OpenRouter provider features for OMP: batch execution and server tools.

## Features

- **Batch API**: `/v1/batches` with 50% cost discount (OpenAI-compatible, multi-endpoint)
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

## License

MIT
