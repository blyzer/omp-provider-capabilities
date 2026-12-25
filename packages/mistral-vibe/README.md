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
| `mistral_vibe_status` | Check a session; once it has ended, get the agent's answer or error |
| `mistral_vibe_cancel` | Cancel a running session |

## Installation

```sh
omp plugin install @omp-provider-capabilities/mistral-vibe
```

## Results

`mistral_vibe_status` returns the agent's answer in `output` when the session has ended, or what went wrong in `error`. After a failure, `output` can be incomplete. A program can also read every event with the adapter's `events()`: it starts from the first event and ends with the turn, however late you call it.

The tools decline the agent's permission requests, because nobody can answer them, and `mistral_vibe_status` lists them in `declinedPermissions`. Grant what the agent needs in its own CLI first. From code, answer them with `approve()`.

Token counts are 0 when the agent does not report them.

## Settings

With `mistral-vibe.enabled` set to `false`, the package registers no tools. To turn it off, use `omp plugin config set @omp-provider-capabilities/mistral-vibe mistral-vibe.enabled false` or the plugin settings screen, and restart OMP. If you installed with `scripts/install.sh`, set `ompProviderCapabilities: {mistral-vibe: {enabled: false}}` in `~/.omp/agent/config.yml` instead.

## License

MIT
