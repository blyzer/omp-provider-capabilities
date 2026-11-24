# @omp-provider-capabilities/claude-code

Claude Code harness adapter for OMPv1 using the official `@anthropic-ai/claude-agent-sdk`.

This package controls Claude Code as a coding agent — creating sessions, sending prompts, streaming events, and handling cancellation.

## Features

- **HarnessDriver Implementation**: Full session lifecycle via `@anthropic-ai/claude-agent-sdk`
- **Event Normalization**: All events normalized to `HarnessEvent` types
- **Cancellation**: AbortController-based cancellation
- **Usage Tracking**: Token usage and session metrics

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/claude-code
```

## OMP Tools

This package registers 3 OMP tools automatically:

| Tool | Description |
|---|---|
| `claude_code_spawn` | Start a new Claude Code session |
| `claude_code_status` | Check session status |
| `claude_code_cancel` | Cancel a running session |

## Prerequisites

- `@anthropic-ai/claude-agent-sdk >= 0.3.0` (optional peer dependency)
- Claude Code CLI installed and authenticated

## License

MIT
