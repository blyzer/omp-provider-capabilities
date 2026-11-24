# @omp-provider-capabilities/grok-build

Grok Build harness adapter for OMPv1 using the shared ACP protocol client.

This package controls Grok Build as a coding agent via `grok agent stdio` — creating sessions, sending prompts, streaming events, and handling cancellation.

## Features

- **HarnessDriver Implementation**: Full session lifecycle via shared ACP client
- **Event Normalization**: All events normalized to `HarnessEvent` types
- **Cancellation**: Signal-based cancellation
- **Session Resumption**: Resume via `--session-id`

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/grok-build
```

## OMP Tools

This package registers 3 OMP tools automatically:

| Tool | Description |
|---|---|
| `grok_build_spawn` | Start a new Grok Build session |
| `grok_build_status` | Check session status |
| `grok_build_cancel` | Cancel a running session |

## Prerequisites

- Grok Build CLI installed (`grok agent stdio` must be available)
- Path configurable via `GROK_BUILD_PATH` environment variable

## Additional Modes

Grok Build also supports WebSocket server mode (`grok agent serve`) and WebSocket relay mode for detached execution. See the [harness README](../harness/README.md) for details.

## License

MIT
