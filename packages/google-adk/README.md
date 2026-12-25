# @omp-provider-capabilities/google-adk

Google **Agent Development Kit** (`@google/adk`) harness for OMPv1.

This package spawns ADK agents as an **external** control plane (spawn / status / cancel). It is **not** Google Antigravity.

| Surface | Where it lives |
|---|---|
| Antigravity CLI (`agy` / ACP) | **OMPv1 native** — `antigravity-cli` / `omp-antigravity-cli` |
| Google ADK (`LlmAgent` + `InMemoryRunner`) | **This package** |

## Features

- Ask a Gemini model through the official `@google/adk`, in the background, and read its answer
- Several sessions at once, each in its own process, so cancelling one really stops it
- **Text only:** the agent has no tools. It sees the task text and nothing else, so it cannot read files, change code or run commands

## Installation

```sh
omp plugin install @omp-provider-capabilities/google-adk
```

This also installs `@google/adk`. Set `GOOGLE_GENAI_API_KEY`, `GOOGLE_API_KEY` or `GEMINI_API_KEY`.

## OMP Tools

| Tool | Description |
|---|---|
| `google_adk_spawn` | Start a session with a task, and optionally a Gemini model id |
| `google_adk_status` | Get the state, and the answer or the error once the session has ended |
| `google_adk_cancel` | Cancel a running session |

## Settings

With `googleAdk.enabled` set to `false`, the package registers no tools. To turn it off, use `omp plugin config set @omp-provider-capabilities/google-adk googleAdk.enabled false` or the plugin settings screen, and restart OMP. If you installed with `scripts/install.sh`, set `ompProviderCapabilities: {google-adk: {enabled: false}}` in `~/.omp/agent/config.yml` instead.

## License

MIT
