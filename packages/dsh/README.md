# @omp-provider-capabilities/dsh

DeepSeek Harness (DSH) adapter for OMPv1 using the shared ACP protocol client.

This package controls DSH as a coding agent via `dsh acp` — creating sessions, sending prompts, streaming events, and handling cancellation.

## Features

- **HarnessDriver Implementation**: Full session lifecycle via shared ACP client
- **Event Normalization**: All events normalized to `HarnessEvent` types
- **Cancellation**: Signal-based cancellation
- **Session Resumption**: From code, with the adapter's `resume()`

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/dsh
```

## OMP Tools

This package registers 3 OMP tools automatically:

| Tool | Description |
|---|---|
| `dsh_spawn` | Start a new DSH session |
| `dsh_status` | Check a session; once it has ended, get the agent's answer or error |
| `dsh_cancel` | Cancel a running session |

## Prerequisites

- DSH CLI installed (`dsh acp` must be available)
- Path configurable via `DSH_PATH` environment variable

## Results

`dsh_status` returns the agent's answer in `output` when the session has ended, or what went wrong in `error`. After a failure, `output` can be incomplete. A program can also read every event with the adapter's `events()`: it starts from the first event and ends with the turn, however late you call it.

The tools decline the agent's permission requests, because nobody can answer them, and `dsh_status` lists them in `declinedPermissions`. Grant what the agent needs in its own CLI first. From code, answer them with `approve()`.

Token counts are 0 when the agent does not report them.

## Settings

With `dsh.enabled` set to `false`, the package registers no tools. To turn it off, use `omp plugin config set @omp-provider-capabilities/dsh dsh.enabled false` or the plugin settings screen, and restart OMP. If you installed with `scripts/install.sh`, set `ompProviderCapabilities: {dsh: {enabled: false}}` in `~/.omp/agent/config.yml` instead.

## License

MIT
