# OMP Provider Capabilities

**Agentes externos de OMP** para OMPv1: harnesses con SDK/ACP oficiales del fabricante + APIs de **batch**. Prefiere lo nativo de OMPv1 (Advisor, web_search, auth, catálogo, Antigravity) — ver [`19-native-first-cutover.md`](../../research/provider-capabilities/19-native-first-cutover.md).

**29 paquetes en el árbol** · **18 extensiones promocionadas** · **bibliotecas core + harness** · **pruebas con `bun test`**

## Paquetes

### Infraestructura central

| Package | Descripción |
|---|---|
| [`@omp-provider-capabilities/core`](packages/core.md) | Biblioteca: máquina de estados batch, persistencia, elegibilidad, registro de capacidades |
| [`@omp-provider-capabilities/harness`](packages/harness.md) | Biblioteca: contrato HarnessDriver, sesiones, cliente ACP, transporte JSON-RPC |

### Proveedores (promocionados)

| Package | Descripción |
|---|---|
| [`anthropic`](packages/anthropic.md) | Message Batches, Tool Search (Advisor = nativo OMPv1) |
| [`openai`](packages/openai.md) | Batch API, Code Interpreter / File Search |
| [`xai`](packages/xai.md) | Batch + herramientas agenticas (no sustituye web_search) |
| [`openrouter`](packages/openrouter.md) | Batch |
| [`qwen`](packages/qwen.md) | Batch (compatible OpenAI) |
| [`together`](packages/together.md) | Batch (compatible OpenAI) |
| [`mistral`](packages/mistral.md) | Batch, Agents API |
| [`cloudflare`](packages/cloudflare.md) | Batch async (cola) |
| `google` … `junie` | **No promocionados** — OMPv1 ya tiene catálogo/streaming |

### Adaptadores de harness (promocionados)

Cada adaptador registra `*_spawn` / `*_status` / `*_cancel`.

| Package | SDK / protocolo |
|---|---|
| [`claude-code`](packages/claude-code.md) | `@anthropic-ai/claude-agent-sdk` |
| [`codex`](packages/codex.md) | `@openai/codex-sdk` |
| [`google-adk`](packages/google-adk.md) | `@google/adk` (no es Antigravity) |
| ~~`antigravity`~~ | **Deprecado** — Antigravity es nativo OMPv1; ADK → `google-adk` |
| [`copilot`](packages/copilot.md) | `@microsoft/copilot-sdk` |
| [`muse-code-harness`](packages/muse-code-harness.md) | `@muse-code/sdk` |
| [`opencode-harness`](packages/opencode-harness.md) | `@opencode/sdk` |
| [`grok-build`](packages/grok-build.md) | ACP CLI (`grok agent stdio`) |
| [`dsh`](packages/dsh.md) | ACP CLI |
| [`kimi-code`](packages/kimi-code.md) | ACP CLI |
| [`kiro-harness`](packages/kiro-harness.md) | ACP CLI |
| [`kilo-code`](packages/kilo-code.md) | ACP CLI |

## Instalación

```bash
omp plugin install @omp-provider-capabilities/anthropic
omp plugin install @omp-provider-capabilities/claude-code
omp plugin marketplace add blyzer/omp-provider-capabilities
bash scripts/install.sh user
```

Guía completa: [INSTALLATION.md](INSTALLATION.md).

## Nombre

- Posicionamiento: **OMP External Agents**
- Scope npm actual: `@omp-provider-capabilities/*` (ya publicado)
- Renombre opcional futuro: `@omp-ext/*` / `@omp-external-agents/*`

## Cobertura

| Proveedor | Batch | Herramientas | Harness |
|---|---|---|---|
| Anthropic | ✓ | Tool Search | `claude-code` |
| OpenAI | ✓ | Code Interpreter / File Search | `codex` |
| xAI | ✓ | Agentic (no search) | `grok-build` |
| OpenRouter / Qwen / Together / Mistral / Cloudflare | ✓ | — | — |
| Microsoft / Meta Muse / OpenCode | — | — | SDK harness |
| DeepSeek / Kimi / Kiro / Kilo | — | — | ACP |
| Google Antigravity | — | — | **Nativo OMPv1** |

## Documentación

- [Índice](INDEX.md)
- [Instalación](INSTALLATION.md)
- [Corte native-first (EN)](../../research/provider-capabilities/19-native-first-cutover.md)
- [i18n](../README.md)

## Licencia

MIT
