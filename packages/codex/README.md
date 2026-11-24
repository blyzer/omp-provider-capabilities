# @omp-provider-capabilities/codex

OpenAI Codex harness adapter for OMPv1.

**Maker SDK target:** `@openai/codex-sdk`. Peers still include transitional `@openai/agents` until the migration wave lands — see `docs/research/provider-capabilities/19-native-first-cutover.md`.

This package controls Codex as an **external** coding agent (spawn/status/cancel). It is not a second OMP chat provider.

## Features

- **HarnessDriver**: Session lifecycle for Codex as an external agent
- **Event Normalization**: `HarnessEvent` types
- **Cancellation**: AbortController-based cancellation
- **Usage Tracking**: Token usage and session metrics

## Installation

```sh
omp plugin install @omp-provider-capabilities/codex
```

## OMP Tools

| Tool | Description |
|---|---|
| `codex_spawn` | Start a new Codex session |
| `codex_status` | Check session status |
| `codex_cancel` | Cancel a running session |

## Prerequisites

- Planned: `@openai/codex-sdk` (optional peer); transitional: `@openai/agents`
- OpenAI Codex authenticated where required

## License

MIT
