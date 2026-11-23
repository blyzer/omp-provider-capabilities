# OMP Provider Capabilities

Modular OMPv1 extension for provider-native features: batch execution, server-side tools, Agent SDK wrappers, and harness protocol adapters (ACP, official SDKs).

**19 packages** · **138 tests passing** · **v0.3.0+**

## Packages

| Package | Description |
|---|---|
| [`@omp-provider-capabilities/core`](packages/core/) | Shared infrastructure: batch state machine, persistence, eligibility, capability registry, official MCP SDK, settings auto-discovery |
| [`@omp-provider-capabilities/anthropic`](packages/anthropic/) | Anthropic: batch API, server-side tools, Claude Code harness (Agent SDK) |
| [`@omp-provider-capabilities/openai`](packages/openai/) | OpenAI: batch API, server-side tools, Codex harness (Agent SDK) |
| [`@omp-provider-capabilities/xai`](packages/xai/) | xAI: batch API, agentic tools, Agent SDK wrapper |
| [`@omp-provider-capabilities/openrouter`](packages/openrouter/) | OpenRouter: batch API, server tools, Agent SDK wrapper |
| [`@omp-provider-capabilities/qwen`](packages/qwen/) | Qwen/Alibaba: batch API (OpenAI-compatible), Agent SDK wrapper |
| [`@omp-provider-capabilities/together`](packages/together/) | Together AI: batch API (OpenAI-compatible), Agent SDK wrapper |
| [`@omp-provider-capabilities/mistral`](packages/mistral/) | Mistral: batch API, Agents API, Agent SDK wrapper |
| [`@omp-provider-capabilities/cloudflare`](packages/cloudflare/) | Cloudflare Workers AI: async batch (queue-based), Agent SDK wrapper |
| [`@omp-provider-capabilities/google`](packages/google/) | Google: Antigravity harness (Agent SDK), Gemini models |
| [`@omp-provider-capabilities/devin`](packages/devin/) | Devin AI: ACP harness adapter, SWE models |
| [`@omp-provider-capabilities/meta`](packages/meta/) | Meta: Muse Code harness (MSP SDK), Muse models |
| [`@omp-provider-capabilities/deepseek`](packages/deepseek/) | DeepSeek: DSH harness adapter, DeepSeek models |
| [`@omp-provider-capabilities/kimi`](packages/kimi/) | Kimi: Kimi Code harness adapter, Kimi models |
| [`@omp-provider-capabilities/kiro`](packages/kiro/) | Kiro: Kiro harness adapter, Kiro models |
| [`@omp-provider-capabilities/kilo`](packages/kilo/) | Kilo: Kilo Code harness adapter, Kilo gateway |
| [`@omp-provider-capabilities/junie`](packages/junie/) | Junie: Junie harness adapter, BYOK config |
| [`@omp-provider-capabilities/copilot`](packages/copilot/) | GitHub Copilot: Copilot harness (Microsoft SDK) |
| [`@omp-provider-capabilities/harness`](packages/harness/) | Shared harness infrastructure: driver contract, ACP protocol client, 6 ACP adapters, OpenCode SDK adapter |

## Installation in OMPv1

Each package is an independent OMPv1 extension. Install only what you need:

```bash
# Install a single package
omp plugin install @omp-provider-capabilities/anthropic
omp plugin install @omp-provider-capabilities/harness

# Install from GitHub
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/anthropic

# Link a local checkout
omp plugin link /path/to/omp-provider-capabilities/packages/anthropic

# Load from source (one invocation)
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

### How OMPv1 Detects the Extension

OMPv1 scans extension directories for:
1. `package.json` with `omp.extensions` manifest → uses declared entries
2. `index.ts` or `index.js` → loads as the entry point

Each package in `packages/` is an independent extension that OMP loads separately.

### Verify Installation

After installing, verify the extension loaded:

```
/extensions
```

You should see entries from `omp-provider-capabilities` packages.

## System Requirements

- **OMPv1** — The extension runs inside OMPv1's extension runtime
- **Node.js 20+** or **Bun** — For development and building
- **TypeScript 5.6+** — For type checking

## Core Features

### Batch Execution

Submit, poll, and collect results from provider batch APIs (up to 50% cost reduction):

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

All batch clients share the same state machine, durable JSON persistence, and eligibility evaluator from `core`.

### Agent SDK Wrappers

Each provider package wraps the official npm Agent SDK with a `HarnessDriver` interface:

| Provider | SDK Package | Harness Adapter |
|---|---|---|
| Anthropic | `@anthropic-ai/claude-agent-sdk` | Claude Code (`claude-code.ts`) |
| OpenAI | `@openai/agents` | Codex (`codex.ts`) |
| Google | `@google/adk` | Antigravity (`antigravity.ts`) |
| Microsoft | `@microsoft/copilot-sdk` | Copilot (`copilot.ts`) |
| Meta | `@muse-code/sdk` | Muse Code (`muse-code.ts`) |
| OpenCode | `@opencode/sdk` | OpenCode (`opencode.ts`) |

SDK imports are optional peer dependencies — the extension compiles and runs without them.

### ACP Protocol Adapters

The `harness` package includes a shared ACP (Agent Client Protocol) client with thin adapters for:

| Adapter | Command | Protocol |
|---|---|---|
| **Grok Build** | `grok agent stdio` | ACP (stdio) |
| **DeepSeek Harness** | `dsh --profile acp` | ACP (stdio) |
| **Kimi Code** | `kimi acp` | ACP (stdio) |
| **Kiro** | `kiro acp` | ACP (stdio) |
| **Kilo Code** | `kilo acp` | ACP (stdio) |

ACP requires an active stdio connection — it's for IDE/tool integration, not detached execution. See `packages/harness/README.md` for headless mode alternatives.

### Official MCP SDK

The `core` package uses the official `@modelcontextprotocol/sdk` (v1.32.2) with stdio, SSE, and HTTP transports, plus Zod type safety.

### Settings Auto-Discovery

Each package declares `omp.settings` in `package.json`. OMPv1's plugin settings UI (⌘,) renders settings automatically. The core `settings-registry.ts` provides programmatic access for slash commands and cross-package configuration.

## Provider Coverage

| Provider | Package | Batch | Server Tools | Agent SDK | Harness |
|---|---|---|---|---|---|
| Anthropic | `anthropic` | ✓ | ✓ Advisor, Tool Search | ✓ | Claude Code |
| OpenAI | `openai` | ✓ | ✓ Code Interpreter, Web Search | ✓ | Codex |
| xAI | `xai` | ✓ | ✓ Agentic tools | ✓ | — |
| Google | `google` | — | — | ✓ | Antigravity |
| Meta | `meta` | — | — | ✓ | Muse Code (MSP) |
| Microsoft | `copilot` | — | — | ✓ | Copilot |
| OpenRouter | `openrouter` | ✓ | ✓ Server tools | ✓ | — |
| Qwen | `qwen` | ✓ | — | ✓ | — |
| Together AI | `together` | ✓ | — | ✓ | — |
| Mistral | `mistral` | ✓ | ✓ Agents API | ✓ | — |
| Cloudflare | `cloudflare` | ✓ async | — | ✓ | — |
| Devin | `devin` | — | — | ✓ | ACP |
| DeepSeek | `deepseek` | — | — | ✓ | ACP |
| Kimi | `kimi` | — | — | ✓ | ACP |
| Kiro | `kiro` | — | — | ✓ | ACP |
| Kilo | `kilo` | — | — | ✓ | ACP |
| Junie | `junie` | — | — | ✓ | ACP |

## Tests

```bash
bun install
bun test
```

**Results:** 138 tests across 13 files, all passing. Tests run without real API credentials.

| Test file | Coverage |
|---|---|
| `packages/core/tests/*.test.ts` | Batch state machine, persistence, eligibility, capabilities |
| `packages/harness/tests/harness.test.ts` | Driver contract, types, session manager |
| `packages/harness/tests/protocol/acp.test.ts` | ACP protocol client, JSON-RPC transport (20 tests) |
| `packages/harness/tests/adapter/*.test.ts` | ACP adapters (Grok Build, DSH, Kimi, Kiro, Kilo) |
| `packages/anthropic/tests/*.test.ts` | Claude Code harness adapter, Agent SDK |
| `packages/openai/tests/*.test.ts` | Codex harness adapter, Agent SDK |
| `packages/google/tests/*.test.ts` | Antigravity harness adapter, Agent SDK |
| `packages/meta/tests/*.test.ts` | Muse Code harness adapter, Agent SDK |
| `packages/copilot/tests/*.test.ts` | Copilot harness adapter, Agent SDK |

## Documentation

- [Capability Matrix](docs/research/provider-capabilities/CAPABILITY_MATRIX.md) — Full provider capability analysis
- [Modular Architecture](docs/research/provider-capabilities/MODULAR_ARCHITECTURE.md) — Package structure and design
- [Installation Guide](INSTALLATION.md) — Detailed installation instructions
- [i18n Documentation](docs/i18n/) — Translated docs in Spanish (es, es-do), Portuguese (pt, pt-br), and Chinese (zh)

## License

MIT
