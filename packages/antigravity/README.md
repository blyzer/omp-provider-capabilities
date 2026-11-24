# @omp-provider-capabilities/antigravity

Google Antigravity harness adapter for OMPv1 using the official `@google/adk` SDK.

This package controls the Antigravity CLI as a coding agent — creating sessions, sending prompts, streaming events, and handling cancellation.

## Features

- **HarnessDriver Implementation**: Full session lifecycle via `@google/adk` LlmAgent
- **Event Normalization**: All events normalized to `HarnessEvent` types
- **Cancellation**: AbortController-based cancellation
- **Usage Tracking**: Token usage and session metrics

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/antigravity
```

## OMP Tools

This package registers 3 OMP tools automatically:

| Tool | Description |
|---|---|
| `antigravity_spawn` | Start a new Antigravity session |
| `antigravity_status` | Check session status |
| `antigravity_cancel` | Cancel a running session |

## Prerequisites

- `@google/adk >= 2.5.0` (optional peer dependency)
- Antigravity CLI installed and authenticated

## License

MIT
