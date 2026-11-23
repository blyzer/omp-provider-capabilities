# @omp-provider-capabilities/devin

Devin AI harness adapter (ACP + REST) and SWE models (SWE-2, SWE-1.7, Kevin-32B)

## Features

- Devin AI harness (ACP + REST fallback)
- SWE model metadata
- Session resumption

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/devin
```

Install from GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/devin
```

Link a local checkout:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/devin
```

Load the extension source for one invocation:

```sh
omp -e /path/to/omp-provider-capabilities/packages/devin/src/index.ts
```

## License

MIT
