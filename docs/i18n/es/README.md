# OMP Provider Capabilities

Extensión modular de OMPv1 para características nativas de proveedores: ejecución por lotes, herramientas del lado del servidor, envoltorios de Agent SDK y adaptadores de protocolo de harness (ACP, SDK oficiales).

**29 paquetes** · **129 pruebas pasando** · **v0.3.0+**

## Paquetes

### Infraestructura Central

| Package | Descripción |
|---|---|
| [`@omp-provider-capabilities/core`](packages/core/) | Shared infrastructure: batch state machine, persistence, eligibility, capability registry, official MCP SDK, settings auto-discovery |
| [`@omp-provider-capabilities/harness`](packages/harness/) | Shared harness infrastructure: driver contract, types, session management, ACP protocol client, JSON-RPC transport |

### Paquetes de Proveedores (17)

| Package | Descripción |
|---|---|
| [`@omp-provider-capabilities/anthropic`](packages/anthropic/) | Anthropic: batch API, server-side tools, Agent SDK wrapper |
| [`@omp-provider-capabilities/openai`](packages/openai/) | OpenAI: batch API, server-side tools, Agent SDK wrapper |
| [`@omp-provider-capabilities/xai`](packages/xai/) | xAI: batch API, agentic tools, Agent SDK wrapper |
| [`@omp-provider-capabilities/openrouter`](packages/openrouter/) | OpenRouter: batch API, server tools, Agent SDK wrapper |
| [`@omp-provider-capabilities/qwen`](packages/qwen/) | Qwen/Alibaba: batch API (OpenAI-compatible), Agent SDK wrapper |
| [`@omp-provider-capabilities/together`](packages/together/) | Together AI: batch API (OpenAI-compatible), Agent SDK wrapper |
| [`@omp-provider-capabilities/mistral`](packages/mistral/) | Mistral: batch API, Agents API, Agent SDK wrapper |
| [`@omp-provider-capabilities/cloudflare`](packages/cloudflare/) | Cloudflare Workers AI: async batch (queue-based), Agent SDK wrapper |
| [`@omp-provider-capabilities/google`](packages/google/) | Google: Agent SDK wrapper, Gemini models |
| [`@omp-provider-capabilities/devin`](packages/devin/) | Devin AI: Agent SDK wrapper, SWE models |
| [`@omp-provider-capabilities/meta`](packages/meta/) | Meta: Agent SDK wrapper, Muse models |
| [`@omp-provider-capabilities/deepseek`](packages/deepseek/) | DeepSeek: Agent SDK wrapper, DeepSeek models |
| [`@omp-provider-capabilities/kimi`](packages/kimi/) | Kimi: Agent SDK wrapper, Kimi models |
| [`@omp-provider-capabilities/kiro`](packages/kiro/) | Kiro: Agent SDK wrapper, Kiro models |
| [`@omp-provider-capabilities/kilo`](packages/kilo/) | Kilo: Agent SDK wrapper, Kilo gateway |
| [`@omp-provider-capabilities/junie`](packages/junie/) | Junie: Agent SDK wrapper, BYOK config |
| [`@omp-provider-capabilities/copilot`](packages/copilot/) | GitHub Copilot: Copilot harness (Microsoft SDK) |

### Adaptadores de Harness (11)

Each harness adapter is independently installable. Install only what you need.

| Package | SDK/Protocolo | Descripción |
|---|---|---|
| [`@omp-provider-capabilities/claude-code`](packages/claude-code/) | @anthropic-ai/claude-agent-sdk | Claude Code harness adapter using @anthropic-ai/claude-agent-sdk |
| [`@omp-provider-capabilities/codex`](packages/codex/) | @openai/agents | OpenAI Codex harness adapter using @openai/agents SDK |
| [`@omp-provider-capabilities/antigravity`](packages/antigravity/) | @google/adk | Google Antigravity harness adapter using @google/adk SDK |
| [`@omp-provider-capabilities/muse-code-harness`](packages/muse-code-harness/) | @muse-code/sdk (MSP) | Meta Muse Code harness adapter using @muse-code/sdk (MSP protocol) |
| [`@omp-provider-capabilities/opencode-harness`](packages/opencode-harness/) | @opencode/sdk | OpenCode harness adapter using @opencode/sdk |
| [`@omp-provider-capabilities/grok-build`](packages/grok-build/) | Shared ACP client | xAI Grok Build harness adapter using shared ACP client |
| [`@omp-provider-capabilities/dsh`](packages/dsh/) | Shared ACP client | DeepSeek Harness adapter using shared ACP client |
| [`@omp-provider-capabilities/kimi-code`](packages/kimi-code/) | Shared ACP client | Kimi Code harness adapter using shared ACP client |
| [`@omp-provider-capabilities/kiro-harness`](packages/kiro-harness/) | Shared ACP client | Kiro harness adapter using shared ACP client |
| [`@omp-provider-capabilities/kilo-code`](packages/kilo-code/) | Shared ACP client | Kilo Code harness adapter using shared ACP client |

## Instalación en OMPv1

Cada paquete es una extensión independiente de OMPv1. Instala solo lo que necesites:

```bash
# Install a provider package
omp plugin install @omp-provider-capabilities/anthropic

# Install a harness adapter
omp plugin install @omp-provider-capabilities/claude-code
```

## Características Principales

### Ejecución por Lotes

Enviar, consultar y recopilar resultados de APIs por lotes de proveedores (hasta 50% de reducción de costos):

| Provider | Package | Discount | Protocol |
|---|---|---|---|
| Anthropic | `anthropic` | 50% | Message Batches API |
| OpenAI | `openai` | 50% | Batch API |
| xAI | `xai` | 20% | OpenAI-compatible batch |
| OpenRouter | `openrouter` | 50% | OpenAI-compatible batch |
| Qwen | `qwen` | 50% | OpenAI-compatible batch |
| Together AI | `together` | 50% | OpenAI-compatible batch |
| Mistral | `mistral` | 50% | OpenAI-compatible batch |
| Cloudflare | `cloudflare` | N/A | Queue-based async |

### Envoltorios de Agent SDK

| Provider | SDK Package | Harness Package |
|---|---|---|
| Anthropic | `@anthropic-ai/claude-agent-sdk` | `claude-code` |
| OpenAI | `@openai/agents` | `codex` |
| Google | `@google/adk` | `antigravity` |
| Microsoft | `@microsoft/copilot-sdk` | `copilot` |
| Meta | `@muse-code/sdk` | `muse-code-harness` |
| OpenCode | `@opencode/sdk` | `opencode-harness` |

### Adaptadores de Protocolo ACP

| Harness Package | Command | Protocol |
|---|---|---|
| `grok-build` | `grok agent stdio` | ACP (stdio) |
| `dsh` | `dsh --profile acp` | ACP (stdio) |
| `kimi-code` | `kimi acp` | ACP (stdio) |
| `kiro-harness` | `kiro acp` | ACP (stdio) |
| `kilo-code` | `kilo acp` | ACP (stdio) |

### MCP Oficial

The `core` package uses the official `@modelcontextprotocol/sdk` (v1.32.2).

### Auto-Detección de Configuración

Each package declares `omp.settings` in `package.json`.

## MIT

MIT
