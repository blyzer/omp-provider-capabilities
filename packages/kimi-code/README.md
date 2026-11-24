# @omp-provider-capabilities/kimi-code

Kimi Code harness adapter for OMPv1 using the shared ACP protocol client.

This package controls Kimi Code as a coding agent via `kimi acp` — creating sessions, sending prompts, streaming events, and handling cancellation.

## Features

- **HarnessDriver Implementation**: Full session lifecycle via shared ACP client
- **Event Normalization**: All events normalized to `HarnessEvent` types
- **Cancellation**: Signal-based cancellation
- **Session Resumption**: Resume via `--session-id`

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
| `kimi_code_status` | Check session status |
| `kimi_code_cancel` | Cancel a running session |

## Prerequisites

- Kimi Code CLI installed (`kimi acp` must be available)
- Path configurable via `KIMI_CODE_PATH` environment variable

## Additional Modes

Kimi Code also supports web server mode (`kimi web`) with REST + WebSocket API, and headless mode (`kimi -p`). See the [harness README](../harness/README.md) for details.

## License

MIT
