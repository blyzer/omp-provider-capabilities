# OMP Provider Capabilities

**Agentes externos do OMP** para OMPv1: harnesses com SDK/ACP oficiais do fabricante + APIs de **batch**. Prefere o nativo do OMPv1 (Advisor, web_search, auth, catálogo, Antigravity) — veja [`19-native-first-cutover.md`](../../research/provider-capabilities/19-native-first-cutover.md).

**29 pacotes na árvore** · **18 extensões promovidas** · **bibliotecas core + harness** · **testes com `bun test`**

## Pacotes

### Infraestrutura

| Package | Descrição |
|---|---|
| [`core`](packages/core.md) | Biblioteca: batch, persistência, elegibilidade, registro de capacidades |
| [`harness`](packages/harness.md) | Biblioteca: HarnessDriver, sessões, cliente ACP, JSON-RPC |

### Provedores promovidos

| Package | Descrição |
|---|---|
| [`anthropic`](packages/anthropic.md) | Message Batches, Tool Search (Advisor = nativo OMPv1) |
| [`openai`](packages/openai.md) | Batch, Code Interpreter / File Search |
| [`xai`](packages/xai.md) | Batch + ferramentas agênticas (não substitui web_search) |
| [`openrouter`](packages/openrouter.md) / [`qwen`](packages/qwen.md) / [`together`](packages/together.md) / [`mistral`](packages/mistral.md) / [`cloudflare`](packages/cloudflare.md) | Batch |
| `google` … `junie` | **Não promovidos** — OMPv1 já tem catálogo/streaming |

### Adaptadores de harness promovidos

| Package | SDK / protocolo |
|---|---|
| [`claude-code`](packages/claude-code.md) | `@anthropic-ai/claude-agent-sdk` |
| [`codex`](packages/codex.md) | `@openai/codex-sdk` |
| [`google-adk`](packages/google-adk.md) | `@google/adk` (não é Antigravity) |
| ~~`antigravity`~~ | **Descontinuado** — Antigravity nativo OMPv1; ADK → `google-adk` |
| [`copilot`](packages/copilot.md) | `@microsoft/copilot-sdk` |
| [`muse-code-harness`](packages/muse-code-harness.md) | `@muse-code/sdk` |
| [`opencode-harness`](packages/opencode-harness.md) | `@opencode/sdk` |
| [`grok-build`](packages/grok-build.md), [`dsh`](packages/dsh.md), [`kimi-code`](packages/kimi-code.md), [`kiro-harness`](packages/kiro-harness.md), [`kilo-code`](packages/kilo-code.md) | ACP CLI do fabricante |

## Instalação

```bash
omp plugin install @omp-provider-capabilities/anthropic
omp plugin install @omp-provider-capabilities/claude-code
bash scripts/install.sh user
```

Guia: [INSTALLATION.md](INSTALLATION.md).

## Nome

- Posicionamento: **OMP External Agents**
- Scope npm atual: `@omp-provider-capabilities/*`
- Renomeação futura opcional: `@omp-external-agents/*`

## Documentação

- [Índice](INDEX.md) · [Instalação](INSTALLATION.md) · [Corte native-first](../../research/provider-capabilities/19-native-first-cutover.md) · [i18n](../README.md)

## Licença

MIT
