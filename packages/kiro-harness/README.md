# @omp-provider-capabilities/kiro-harness

Kiro harness adapter for OMPv1 using the shared ACP protocol client.

This package controls Kiro as a coding agent via `kiro-cli acp` — creating sessions, sending prompts, streaming events, and handling cancellation.

## Features

- **HarnessDriver Implementation**: Full session lifecycle via shared ACP client
- **Event Normalization**: All events normalized to `HarnessEvent` types
- **Cancellation**: Signal-based cancellation
- **Session Resumption**: Resume via `--session-id`

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/kiro-harness
```

## OMP Tools

This package registers 3 OMP tools automatically:

| Tool | Description |
|---|---|
| `kiro_spawn` | Start a new Kiro session |
| `kiro_status` | Check session status |
| `kiro_cancel` | Cancel a running session |

## Prerequisites

- Kiro CLI installed (`kiro-cli acp` must be available)
- Path configurable via `KIRO_PATH` environment variable

## Additional Modes

Kiro also supports headless mode (`kiro-cli chat --no-interactive`) for CI/CD. See the [harness README](../harness/README.md) for details.

## License

MIT
