# @omp-provider-capabilities/qwen

Qwen (Alibaba/Dashscope) provider features for OMP: batch execution via its OpenAI-compatible API.

## Features

- **Batch API** (50% discount): `qwen_batch_submit` sends a batch (one model each); `qwen_batch_job` lists jobs, checks one, reads results or cancels
- **Regions**: uses the Beijing endpoint. For a Singapore key set `DASHSCOPE_BATCH_BASE_URL=https://dashscope-intl.aliyuncs.com/compatible-mode`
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

## Settings

`batch.enabled` controls the batch tools. To turn it off, use `omp plugin config set @omp-provider-capabilities/qwen batch.enabled false` or the plugin settings screen, and restart OMP. If you installed with `scripts/install.sh`, set `ompProviderCapabilities: {qwen: {batch.enabled: false}}` in `~/.omp/agent/config.yml` instead.

## License

MIT
