# @omp-provider-capabilities/together

Together AI provider features for OMP: batch execution via OpenAI-compatible API.

## Features

- **Batch API**: `/v1/batches` with 50% cost discount (OpenAI-compatible)
- **Model Aggregation**: Access to a wide range of open-source models

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/together
```

Install from GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/together
```

Link a local checkout:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/together
```

Load the extension source for one invocation:

```sh
omp -e /path/to/omp-provider-capabilities/packages/together/src/index.ts
```

## License

MIT
