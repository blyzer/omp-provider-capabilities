# OMP Provider Capabilities

Modular OMPv1 extension for provider-native features: batch execution, server-side tools, Agent SDK wrappers, and harness protocol adapters (ACP, official SDKs).

**29 packages** · **27 installable extensions** · **core + harness libraries** · **tests via `bun test`**

## Packages

### Core Infrastructure

| Package | Description |
|---|---|
| [`@omp-provider-capabilities/core`](packages/core/) | Shared infrastructure: batch state machine, persistence, eligibility, capability registry, official MCP SDK, settings auto-discovery |
| [`@omp-provider-capabilities/harness`](packages/harness/) | Shared harness infrastructure: driver contract, types, session management, ACP protocol client, JSON-RPC transport |

### Provider Packages (16)

| Package | Description |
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

### Harness Adapters (12)

Each harness adapter is independently installable and registers OMP tools automatically. Install only what you need.

Every harness package registers three OMP tools:
- **`*_spawn`** — Start a new session
- **`*_status`** — Check session status
- **`*_cancel`** — Cancel a running session

| Package | SDK/Protocol | OMP Tools |
|---|---|---|
| [`@omp-provider-capabilities/claude-code`](packages/claude-code/) | @anthropic-ai/claude-agent-sdk | `claude_code_spawn`, `claude_code_status`, `claude_code_cancel` |
| [`@omp-provider-capabilities/codex`](packages/codex/) | @openai/agents | `codex_spawn`, `codex_status`, `codex_cancel` |
| [`@omp-provider-capabilities/antigravity`](packages/antigravity/) | @google/adk | `antigravity_spawn`, `antigravity_status`, `antigravity_cancel` |
| [`@omp-provider-capabilities/copilot`](packages/copilot/) | @microsoft/copilot-sdk | `copilot_spawn`, `copilot_status`, `copilot_cancel` |
| [`@omp-provider-capabilities/muse-code-harness`](packages/muse-code-harness/) | @muse-code/sdk (MSP) | `muse_code_spawn`, `muse_code_status`, `muse_code_cancel` |
| [`@omp-provider-capabilities/opencode-harness`](packages/opencode-harness/) | @opencode/sdk | `opencode_spawn`, `opencode_status`, `opencode_cancel` |
| [`@omp-provider-capabilities/grok-build`](packages/grok-build/) | Shared ACP client | `grok_build_spawn`, `grok_build_status`, `grok_build_cancel` |
| [`@omp-provider-capabilities/dsh`](packages/dsh/) | Shared ACP client | `dsh_spawn`, `dsh_status`, `dsh_cancel` |
| [`@omp-provider-capabilities/kimi-code`](packages/kimi-code/) | Shared ACP client | `kimi_code_spawn`, `kimi_code_status`, `kimi_code_cancel` |
| [`@omp-provider-capabilities/kiro-harness`](packages/kiro-harness/) | Shared ACP client | `kiro_spawn`, `kiro_status`, `kiro_cancel` |
| [`@omp-provider-capabilities/kilo-code`](packages/kilo-code/) | Shared ACP client | `kilo_code_spawn`, `kilo_code_status`, `kilo_code_cancel` |

## Installation in OMPv1

Each package is an independent OMPv1 extension. Install only what you need:

```bash
# Install a provider package (batch APIs + server-side tools)
omp plugin install @omp-provider-capabilities/anthropic

# Install a harness adapter (independent package)
omp plugin install @omp-provider-capabilities/claude-code

# Install from GitHub marketplace catalog
omp plugin marketplace add blyzer/omp-provider-capabilities
omp plugin install anthropic@omp-provider-capabilities

# Link a local checkout
omp plugin link /path/to/omp-provider-capabilities/packages/anthropic

# Or symlink all installable packages for local development
bash scripts/install.sh user

# Load from source (one invocation)
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

`core` and `harness` are **libraries** (no extension factory). Install provider/adapter packages; they depend on those libraries.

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

Each provider package wraps the official npm Agent SDK. The corresponding harness adapter is a separate independently installable package:

| Provider | SDK Package | Harness Package |
|---|---|---|
| Anthropic | `@anthropic-ai/claude-agent-sdk` | `@omp-provider-capabilities/claude-code` |
| OpenAI | `@openai/agents` | `@omp-provider-capabilities/codex` |
| Google | `@google/adk` | `@omp-provider-capabilities/antigravity` |
| Microsoft | `@microsoft/copilot-sdk` | `@omp-provider-capabilities/copilot` |
| Meta | `@muse-code/sdk` | `@omp-provider-capabilities/muse-code-harness` |
| OpenCode | `@opencode/sdk` | `@omp-provider-capabilities/opencode-harness` |

SDK imports are optional peer dependencies — the extension compiles and runs without them.

### ACP Protocol Adapters

The `harness` package provides a shared ACP (Agent Client Protocol) client. Each ACP-based harness is a separate package:

| Harness Package | Command | Protocol |
|---|---|---|
| `@omp-provider-capabilities/grok-build` | `grok agent stdio` | ACP (stdio) |
| `@omp-provider-capabilities/dsh` | `dsh --profile acp` | ACP (stdio) |
| `@omp-provider-capabilities/kimi-code` | `kimi acp` | ACP (stdio) |
| `@omp-provider-capabilities/kiro-harness` | `kiro acp` | ACP (stdio) |
| `@omp-provider-capabilities/kilo-code` | `kilo acp` | ACP (stdio) |

ACP requires an active stdio connection — it's for IDE/tool integration, not detached execution. See `packages/harness/README.md` for headless mode alternatives.

### Official MCP SDK

The `core` package uses the official `@modelcontextprotocol/sdk` (v1.32.2) with stdio, SSE, and HTTP transports, plus Zod type safety.

### Settings Auto-Discovery

Each package declares `omp.settings` in `package.json`. OMPv1's plugin settings UI (⌘,) renders settings automatically. The core `settings-registry.ts` provides programmatic access for slash commands and cross-package configuration.

## Provider Coverage

| Provider | Provider Package | Batch | Server Tools | Agent SDK | Harness Package |
|---|---|---|---|---|---|
| Anthropic | `anthropic` | ✓ | ✓ Advisor, Tool Search | ✓ | `claude-code` |
| OpenAI | `openai` | ✓ | ✓ Code Interpreter, Web Search | ✓ | `codex` |
| xAI | `xai` | ✓ | ✓ Agentic tools | ✓ | `grok-build` |
| Google | `google` | — | — | ✓ | `antigravity` |
| Meta | `meta` | — | — | ✓ | `muse-code-harness` |
| Microsoft | — | — | — | — | `copilot` |
| OpenRouter | `openrouter` | ✓ | ✓ Server tools | ✓ | — |
| Qwen | `qwen` | ✓ | — | ✓ | — |
| Together AI | `together` | ✓ | — | ✓ | — |
| Mistral | `mistral` | ✓ | ✓ Agents API | ✓ | — |
| Cloudflare | `cloudflare` | ✓ async | — | ✓ | — |
| Devin | `devin` | — | — | ✓ | — |
| DeepSeek | `deepseek` | — | — | ✓ | `dsh` |
| Kimi | `kimi` | — | — | ✓ | `kimi-code` |
| Kiro | `kiro` | — | — | ✓ | `kiro-harness` |
| Kilo | `kilo` | — | — | ✓ | `kilo-code` |
| Junie | `junie` | — | — | ✓ | — |
| OpenCode | — | — | — | — | `opencode-harness` |

## Tests

```bash
bun install
bun test
```

**Results:** 129 tests across 12 files, all passing. Tests run without real API credentials.

| Test file | Coverage |
|---|---|
| `packages/core/tests/*.test.ts` | Batch state machine, persistence, eligibility, capabilities |
| `packages/harness/tests/harness.test.ts` | Driver contract, types, session manager |
| `packages/harness/tests/protocol/acp.test.ts` | ACP protocol client, JSON-RPC transport (20 tests) |
| `packages/claude-code/tests/*.test.ts` | Claude Code harness adapter |
| `packages/codex/tests/*.test.ts` | Codex harness adapter |
| `packages/antigravity/tests/*.test.ts` | Antigravity harness adapter |
| `packages/muse-code-harness/tests/*.test.ts` | Muse Code harness adapter |
| `packages/grok-build/tests/*.test.ts` | Grok Build ACP adapter |
| `packages/copilot/tests/*.test.ts` | Copilot harness adapter |

## Documentation

- [Capability Matrix](docs/research/provider-capabilities/CAPABILITY_MATRIX.md) — Full provider capability analysis
- [Modular Architecture](docs/research/provider-capabilities/MODULAR_ARCHITECTURE.md) — Package structure and design
- [Installation Guide](INSTALLATION.md) — Detailed installation instructions
- [i18n Documentation](docs/i18n/) — Translated docs in Spanish (es, es-do), Portuguese (pt, pt-br), and Chinese (zh)

## License

MIT
