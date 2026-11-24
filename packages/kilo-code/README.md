# @omp-provider-capabilities/kilo-code

Kilo Code harness adapter for OMPv1 using the shared ACP protocol client.

This package controls Kilo Code as a coding agent via `kilo acp` — creating sessions, sending prompts, streaming events, and handling cancellation.

## Features

- **HarnessDriver Implementation**: Full session lifecycle via shared ACP client
- **Event Normalization**: All events normalized to `HarnessEvent` types
- **Cancellation**: Signal-based cancellation
- **Session Resumption**: Resume via `--session-id`

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/kilo-code
```

## OMP Tools

This package registers 3 OMP tools automatically:

| Tool | Description |
|---|---|
| `kilo_code_spawn` | Start a new Kilo Code session |
| `kilo_code_status` | Check session status |
| `kilo_code_cancel` | Cancel a running session |

## Prerequisites

- Kilo Code CLI installed (`kilo acp` must be available)
- Path configurable via `KILO_CODE_PATH` environment variable

## Additional Modes

Kilo Code also supports server mode (`kilo serve`), attach mode (`kilo attach`), and remote relay (`kilo remote`). See the [harness README](../harness/README.md) for details.

## License

MIT
