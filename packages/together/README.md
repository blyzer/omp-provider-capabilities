# @omp-provider-capabilities/together

Together AI provider features for OMP: batch execution.

## Features

- **Batch API** (separate rate limits; chat models have no batch discount): `together_batch_submit` sends a batch (one model each); `together_batch_job` lists jobs, checks one, reads results or cancels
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

## Settings

`batch.enabled` controls the batch tools. To turn it off, use `omp plugin config set @omp-provider-capabilities/together batch.enabled false` or the plugin settings screen, and restart OMP. If you installed with `scripts/install.sh`, set `ompProviderCapabilities: {together: {batch.enabled: false}}` in `~/.omp/agent/config.yml` instead.

## License

MIT
