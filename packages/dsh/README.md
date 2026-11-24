# @omp-provider-capabilities/dsh

DeepSeek Harness (DSH) adapter for OMPv1 using the shared ACP protocol client.

This package controls DSH as a coding agent via `dsh acp` — creating sessions, sending prompts, streaming events, and handling cancellation.

## Features

- **HarnessDriver Implementation**: Full session lifecycle via shared ACP client
- **Event Normalization**: All events normalized to `HarnessEvent` types
- **Cancellation**: Signal-based cancellation
- **Session Resumption**: Resume via `--session-id`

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
| `dsh_status` | Check session status |
| `dsh_cancel` | Cancel a running session |

## Prerequisites

- DSH CLI installed (`dsh acp` must be available)
- Path configurable via `DSH_PATH` environment variable

## License

MIT
