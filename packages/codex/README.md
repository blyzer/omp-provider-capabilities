# @omp-provider-capabilities/codex

OpenAI Codex harness adapter for OMPv1 using **`@openai/codex-sdk`**.

This package controls Codex as an **external** coding agent (spawn/status/cancel). It is not a second OMP chat provider (`openai-codex-*` remains native for inference).

## Features

- **HarnessDriver** over official `Codex` / `Thread` APIs
- Streaming via `thread.runStreamed()`
- Cancellation via `AbortSignal`
- Usage from `turn.completed` events

## Installation

```sh
omp plugin install @omp-provider-capabilities/codex
npm install @openai/codex-sdk
```

Authenticate via Codex CLI / ChatGPT login, or set `OPENAI_API_KEY`.

## OMP Tools

| Tool | Description |
|---|---|
| `codex_spawn` | Start a new Codex session |
| `codex_status` | Check session status |
| `codex_cancel` | Cancel a running session |

## License

MIT
