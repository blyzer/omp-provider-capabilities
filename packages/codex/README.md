# @omp-provider-capabilities/codex

OpenAI Codex harness adapter for OMPv1 using the official `@openai/agents` SDK.

This package controls OpenAI Codex as a coding agent — creating sessions, sending prompts, streaming events, and handling cancellation.

## Features

- **HarnessDriver Implementation**: Full session lifecycle via `@openai/agents`
- **Event Normalization**: All events normalized to `HarnessEvent` types
- **Cancellation**: AbortController-based cancellation
- **Usage Tracking**: Token usage and session metrics

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/codex
```

## OMP Tools

This package registers 3 OMP tools automatically:

| Tool | Description |
|---|---|
| `codex_spawn` | Start a new Codex session |
| `codex_status` | Check session status |
| `codex_cancel` | Cancel a running session |

## Prerequisites

- `@openai/agents >= 0.22.0` (optional peer dependency)
- OpenAI Codex CLI installed and authenticated

## License

MIT
