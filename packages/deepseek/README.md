# @omp-provider-capabilities/deepseek

DeepSeek provider extension: Agent SDK wrapper for DeepSeek models (V3, R1, V4-Pro).

OMPv1 already handles DeepSeek API streaming natively via `deepseek.kdl`.
This package provides only the Agent SDK wrapper for programmatic agent loops.

## Features

- DeepSeek Agent SDK wrapper
- DeepSeek model metadata

For the DeepSeek Harness (DSH) adapter, install separately:
  omp plugin install @omp-provider-capabilities/dsh

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/deepseek
```

Install from GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/deepseek
```

Link a local checkout:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/deepseek
```

Load the extension source for one invocation:

```sh
omp -e /path/to/omp-provider-capabilities/packages/deepseek/src/index.ts
```

## License

MIT
