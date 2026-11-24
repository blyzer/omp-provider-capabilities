# @omp-provider-capabilities/devin

Devin AI provider extension: Agent SDK wrapper and SWE models (SWE-2, SWE-1.7, Kevin-32B).

OMPv1 already handles Devin API streaming natively via `devin.ts`.
This package provides only the Agent SDK wrapper for programmatic agent loops.

For the Devin harness adapter, install separately:

```sh
omp plugin install @omp-provider-capabilities/devin-harness
```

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
