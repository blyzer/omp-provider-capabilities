# @omp-provider-capabilities/kilo

Kilo provider extension: Agent SDK wrapper and Kilo gateway (500+ models from 60+ providers).

## Features

- Kilo Agent SDK wrapper
- Kilo gateway metadata
- 500+ model support

For the Kilo Code harness adapter, install separately:
  omp plugin install @omp-provider-capabilities/kilo-code

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/kilo
```

Install from GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/kilo
```

Link a local checkout:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/kilo
```

Load the extension source for one invocation:

```sh
omp -e /path/to/omp-provider-capabilities/packages/kilo/src/index.ts
```

## License

MIT
