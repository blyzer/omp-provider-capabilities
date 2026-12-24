# @omp-provider-capabilities/kimi

Kimi provider extension: Agent SDK wrapper and Kimi models (K3.1 Pro by default).

## Features

- Kimi Agent SDK wrapper
- Kimi model metadata

For the Kimi Code harness adapter, install separately:
  omp plugin install @omp-provider-capabilities/kimi-code

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/kimi
```

Install from GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/kimi
```

Link a local checkout:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/kimi
```

Load the extension source for one invocation:

```sh
omp -e /path/to/omp-provider-capabilities/packages/kimi/src/index.ts
```

## License

MIT
