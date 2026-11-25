# @omp-provider-capabilities/google-adk

Google **Agent Development Kit** (`@google/adk`) harness for OMPv1.

This package spawns ADK agents as an **external** control plane (spawn / status / cancel). It is **not** Google Antigravity.

| Surface | Where it lives |
|---|---|
| Antigravity CLI (`agy` / ACP) | **OMPv1 native** — `antigravity-cli` / `omp-antigravity-cli` |
| Google ADK (`LlmAgent` + `InMemoryRunner`) | **This package** |

## Features

- `HarnessDriver` over official `@google/adk`
- `LlmAgent` + `InMemoryRunner.runEphemeral` (maker-documented API)
- Normalized `HarnessEvent` stream
- Cancellation via `AbortSignal`

## Installation

```sh
omp plugin install @omp-provider-capabilities/google-adk
npm install @google/adk
```

Set `GOOGLE_GENAI_API_KEY` (or call `adapter.initialize(apiKey)`).

## OMP Tools

| Tool | Description |
|---|---|
| `google_adk_spawn` | Start an ADK agent session |
| `google_adk_status` | Check session status |
| `google_adk_cancel` | Cancel a running session |

## License

MIT
