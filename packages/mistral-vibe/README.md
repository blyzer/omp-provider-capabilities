# @omp-provider-capabilities/mistral-vibe

Mistral **Vibe** harness for OMPv1 via the maker ACP binary `vibe-acp`.

Docs: [Use Vibe in other IDEs](https://docs.mistral.ai/vibe/code/use-vibe-in-other-ides) · [ACP setup](https://github.com/mistralai/mistral-vibe/blob/main/docs/acp-setup.md)

This is the **external agent** surface (spawn/status/cancel). Mistral batch / Agents API tools stay in `@omp-provider-capabilities/mistral`. Do not use the deprecated Mistral Code Enterprise JetBrains plugin — maker path is Vibe through ACP.

## Prerequisites

```sh
# Install Vibe CLI (provides `vibe` + `vibe-acp`)
curl -LsSf https://mistral.ai/vibe/install.sh | bash
# or: uv tool install --python 3.14 mistral-vibe

command -v vibe-acp
# Authenticate once via `vibe` (browser or API key / ~/.vibe/)
```

Override binary: `MISTRAL_VIBE_ACP_PATH` or `VIBE_ACP_PATH`.

## OMP tools

| Tool | Purpose |
|---|---|
| `mistral_vibe_spawn` | Start a Vibe ACP session |
| `mistral_vibe_status` | Session status |
| `mistral_vibe_cancel` | Cancel a running session |

## Installation

```sh
omp plugin install @omp-provider-capabilities/mistral-vibe
```

## License

MIT
