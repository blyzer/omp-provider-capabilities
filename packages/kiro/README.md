# @omp-provider-capabilities/kiro

Kiro provider extension: Agent SDK wrapper and Kiro models.

Kiro has no public chat API, so `KiroAgentSDK` is unavailable and returns an error that says so.

## Features

- Kiro model metadata

For the Kiro harness adapter, install separately:
  omp plugin install @omp-provider-capabilities/kiro-harness

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/kiro
```

Install from GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/kiro
```

Link a local checkout:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/kiro
```

Load the extension source for one invocation:

```sh
omp -e /path/to/omp-provider-capabilities/packages/kiro/src/index.ts
```

## License

MIT
