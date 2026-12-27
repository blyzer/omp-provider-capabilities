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

# The adapter only finds the SDK in OMP's plugin directory
cd ~/.omp/plugins
npm install @openai/codex-sdk
```

Authenticate via Codex CLI / ChatGPT login, or set `OPENAI_API_KEY`.

## OMP Tools

| Tool | Description |
|---|---|
| `codex_spawn` | Start a new Codex session |
| `codex_status` | Check a session; once it has ended, get the agent's answer or error |
| `codex_cancel` | Cancel a running session |

## Results

`codex_status` returns the agent's answer in `output` when the session has ended, or what went wrong in `error`. After a failure, `output` can be incomplete. A program can also read every event with the adapter's `events()`: it starts from the first event and ends with the turn, however late you call it.

## Settings

With `codex.enabled` set to `false`, the package registers no tools. To turn it off, use `omp plugin config set @omp-provider-capabilities/codex codex.enabled false` or the plugin settings screen, and restart OMP. If you installed with `scripts/install.sh`, set `ompProviderCapabilities: {codex: {enabled: false}}` in `~/.omp/agent/config.yml` instead.

## License

MIT
