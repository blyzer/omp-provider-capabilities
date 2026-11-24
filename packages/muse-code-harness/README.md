# @omp-provider-capabilities/muse-code-harness

Meta Muse Code harness adapter for OMPv1 using the official `@muse-code/sdk` (MSP protocol).

This package controls Muse Code as a coding agent via Muse Session Protocol — creating sessions, sending prompts, streaming events, and handling cancellation.

## Features

- **HarnessDriver Implementation**: Full session lifecycle via `@muse-code/sdk` MuseClient
- **Event Normalization**: All events normalized to `HarnessEvent` types
- **Cancellation**: AbortController-based cancellation
- **Session Resumption**: Resume existing sessions

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/muse-code-harness
```

## OMP Tools

This package registers 3 OMP tools automatically:

| Tool | Description |
|---|---|
| `muse_code_spawn` | Start a new Muse Code session |
| `muse_code_status` | Check session status |
| `muse_code_cancel` | Cancel a running session |

## Prerequisites

- `@muse-code/sdk >= 1.4.0` (optional peer dependency)
- Muse Code CLI installed and authenticated

## License

MIT
