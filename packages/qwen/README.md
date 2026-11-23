# @omp-provider-capabilities/qwen

Qwen (Alibaba/Dashscope) provider features for OMP: batch execution via OpenAI-compatible API.

## Features

- **Batch API**: `/v1/batches` with 50% cost discount (OpenAI-compatible)
- **256K Context**: Extended context window for batch jobs
- **Dashscope Integration**: Native support for Alibaba Cloud's Dashscope platform

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/qwen
```

Install from GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/qwen
```

Link a local checkout:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/qwen
```

Load the extension source for one invocation:

```sh
omp -e /path/to/omp-provider-capabilities/packages/qwen/src/index.ts
```

## License

MIT
