# @omp-provider-capabilities/kimi-code

Kimi Code harness adapter for OMPv1 using the shared ACP protocol client.

This package controls Kimi Code as a coding agent via `kimi acp` — creating sessions, sending prompts, streaming events, and handling cancellation.

## Features

- **HarnessDriver Implementation**: Full session lifecycle via shared ACP client
- **Event Normalization**: All events normalized to `HarnessEvent` types
- **Cancellation**: Signal-based cancellation
- **Session Resumption**: From code, with the adapter's `resume()`

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/kimi-code
```

## OMP Tools

This package registers 3 OMP tools automatically:

| Tool | Description |
|---|---|
| `kimi_code_spawn` | Start a new Kimi Code session |
| `kimi_code_status` | Check a session; once it has ended, get the agent's answer or error |
| `kimi_code_cancel` | Cancel a running session |

## Prerequisites

- Kimi Code CLI installed (`kimi acp` must be available)
- Path configurable via `KIMI_CODE_PATH` environment variable

## Additional Modes

Kimi Code also supports web server mode (`kimi web`) with REST + WebSocket API, and headless mode (`kimi -p`). See the [harness README](../harness/README.md) for details.

## Results

`kimi_code_status` returns the agent's answer in `output` when the session has ended, or what went wrong in `error`. After a failure, `output` can be incomplete. A program can also read every event with the adapter's `events()`: it starts from the first event and ends with the turn, however late you call it.

The tools decline the agent's permission requests, because nobody can answer them, and `kimi_code_status` lists them in `declinedPermissions`. Grant what the agent needs in its own CLI first. From code, answer them with `approve()`.

Token counts are 0 when the agent does not report them.

## Settings

With `kimi-code.enabled` set to `false`, the package registers no tools. To turn it off, use `omp plugin config set @omp-provider-capabilities/kimi-code kimi-code.enabled false` or the plugin settings screen, and restart OMP. If you installed with `scripts/install.sh`, set `ompProviderCapabilities: {kimi-code: {enabled: false}}` in `~/.omp/agent/config.yml` instead.

## License

MIT
