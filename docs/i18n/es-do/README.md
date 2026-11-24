# OMP Provider Capabilities

**Agentes externos de OMP** pa’ OMPv1: harnesses con SDK/ACP oficiales del fabricante + APIs de **batch**. Usa primero lo nativo de OMPv1 (Advisor, web_search, auth, catálogo, Antigravity) — mira [`19-native-first-cutover.md`](../../research/provider-capabilities/19-native-first-cutover.md).

**29 paquetes en el árbol** · **18 extensiones promocionadas** · **librerías core + harness** · **pruebas con `bun test`**

## Paquetes

### Infraestructura

| Package | Descripción |
|---|---|
| [`core`](packages/core.md) | Librería: batch, persistencia, elegibilidad, registro de capacidades |
| [`harness`](packages/harness.md) | Librería: HarnessDriver, sesiones, cliente ACP, JSON-RPC |

### Proveedores promocionados

| Package | Descripción |
|---|---|
| [`anthropic`](packages/anthropic.md) | Message Batches, Tool Search (Advisor = nativo OMPv1) |
| [`openai`](packages/openai.md) | Batch, Code Interpreter / File Search |
| [`xai`](packages/xai.md) | Batch + tools agenticas (no reemplaza web_search) |
| [`openrouter`](packages/openrouter.md) / [`qwen`](packages/qwen.md) / [`together`](packages/together.md) / [`mistral`](packages/mistral.md) / [`cloudflare`](packages/cloudflare.md) | Batch |
| `google` … `junie` | **No se promocionan** — OMPv1 ya los tiene en catálogo |

### Harnesses promocionados

| Package | SDK / protocolo |
|---|---|
| [`claude-code`](packages/claude-code.md) | `@anthropic-ai/claude-agent-sdk` |
| [`codex`](packages/codex.md) | `@openai/codex-sdk` |
| [`google-adk`](packages/google-adk.md) | `@google/adk` (no es Antigravity) |
| ~~`antigravity`~~ | **Deprecado** — Antigravity nativo OMPv1; ADK → `google-adk` |
| [`copilot`](packages/copilot.md) | `@microsoft/copilot-sdk` |
| [`muse-code-harness`](packages/muse-code-harness.md) | `@muse-code/sdk` |
| [`opencode-harness`](packages/opencode-harness.md) | `@opencode/sdk` |
| [`grok-build`](packages/grok-build.md), [`dsh`](packages/dsh.md), [`kimi-code`](packages/kimi-code.md), [`kiro-harness`](packages/kiro-harness.md), [`kilo-code`](packages/kilo-code.md) | ACP CLI del fabricante |

## Instalación

```bash
omp plugin install @omp-provider-capabilities/anthropic
omp plugin install @omp-provider-capabilities/claude-code
bash scripts/install.sh user
```

Detalle: [INSTALLATION.md](INSTALLATION.md).

## Nombre

- Marca: **OMP External Agents**
- Scope npm: `@omp-provider-capabilities/*` (por ahora)
- Renombre futuro opcional: `@omp-external-agents/*`

## Docs

- [Índice](INDEX.md) · [Instalación](INSTALLATION.md) · [Corte native-first](../../research/provider-capabilities/19-native-first-cutover.md) · [i18n](../README.md)

## Licencia

MIT
