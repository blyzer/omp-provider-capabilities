# OMP Provider Capabilities

OMP **External Agents** for OMPv1: maker SDK/ACP harnesses + provider **batch** APIs + maker **server tools** (Anthropic Advisor Tool, OpenAI/xAI/Mistral hosted tools, …). Prefers OMPv1-native Watchdog Advisor, web_search, auth, catalog, Antigravity, and chat prompt-cache — **case-by-case for every provider** in [`docs/research/provider-capabilities/19-native-first-cutover.md`](docs/research/provider-capabilities/19-native-first-cutover.md).

**31 packages in tree** · **20 promoted installable extensions** · **core + harness libraries** · **tests via `bun test`**

## Packages

### Core Infrastructure

| Package | Description |
|---|---|
| [`@omp-provider-capabilities/core`](packages/core/) | Shared infrastructure: batch state machine, persistence, eligibility, capability registry, official MCP SDK, settings auto-discovery |
| [`@omp-provider-capabilities/harness`](packages/harness/) | Shared harness infrastructure: driver contract, types, session management, ACP protocol client, JSON-RPC transport |

### Provider Packages (17)

| Package | Description |
|---|---|
| [`@omp-provider-capabilities/anthropic`](packages/anthropic/) | Anthropic: batch, Advisor Tool / Tool Search / Programmatic Tools (direct HTTP), Agent SDK wrapper |
| [`@omp-provider-capabilities/openai`](packages/openai/) | OpenAI: batch API, server-side tools, Agent SDK wrapper |
| [`@omp-provider-capabilities/xai`](packages/xai/) | xAI: batch API, agentic tools, Agent SDK wrapper |
| [`@omp-provider-capabilities/openrouter`](packages/openrouter/) | OpenRouter: batch API, server tools, Agent SDK wrapper |
| [`@omp-provider-capabilities/qwen`](packages/qwen/) | Qwen/Alibaba: batch API (OpenAI-compatible), Agent SDK wrapper |
| [`@omp-provider-capabilities/together`](packages/together/) | Together AI: batch API (OpenAI-compatible), Agent SDK wrapper |
| [`@omp-provider-capabilities/mistral`](packages/mistral/) | Mistral: batch API, Agents API, Agent SDK wrapper |
| [`@omp-provider-capabilities/cloudflare`](packages/cloudflare/) | Cloudflare Workers AI: async batch (queue-based), Agent SDK wrapper |
| [`@omp-provider-capabilities/anonymous-providers`](packages/anonymous-providers/) | Free models that need no account (Kilo free models, AI Horde). Each one is off until you turn it on |
| [`google`](packages/google/) … [`junie`](packages/junie/) | **Not promoted** — OMPv1 already catalogs/streams these; see cutover doc |

### Harness Adapters (12)

Each harness adapter is independently installable and registers OMP tools automatically. Install only what you need.

Every promoted harness package registers three OMP tools:
- **`*_spawn`** — Start a new session
- **`*_status`** — Check session status and get the agent's answer when it is done
- **`*_cancel`** — Cancel a running session

| Package | SDK/Protocol | OMP Tools |
|---|---|---|
| [`@omp-provider-capabilities/claude-code`](packages/claude-code/) | `@anthropic-ai/claude-agent-sdk` | `claude_code_spawn`, `claude_code_status`, `claude_code_cancel` |
| [`@omp-provider-capabilities/codex`](packages/codex/) | `@openai/codex-sdk` | `codex_spawn`, `codex_status`, `codex_cancel` |
| [`@omp-provider-capabilities/google-adk`](packages/google-adk/) | `@google/adk` | `google_adk_spawn`, `google_adk_status`, `google_adk_cancel` |
| [`@omp-provider-capabilities/copilot`](packages/copilot/) | `@microsoft/copilot-sdk` | `copilot_spawn`, `copilot_status`, `copilot_cancel` |
| [`@omp-provider-capabilities/muse-code-harness`](packages/muse-code-harness/) | `@muse-code/sdk` (MSP) | `muse_code_spawn`, `muse_code_status`, `muse_code_cancel` |
| [`@omp-provider-capabilities/opencode-harness`](packages/opencode-harness/) | `@opencode/sdk` | `opencode_spawn`, `opencode_status`, `opencode_cancel` |
| [`@omp-provider-capabilities/grok-build`](packages/grok-build/) | Shared ACP client | `grok_build_spawn`, `grok_build_status`, `grok_build_cancel` |
| [`@omp-provider-capabilities/dsh`](packages/dsh/) | Shared ACP client | `dsh_spawn`, `dsh_status`, `dsh_cancel` |
| [`@omp-provider-capabilities/kimi-code`](packages/kimi-code/) | Shared ACP client | `kimi_code_spawn`, `kimi_code_status`, `kimi_code_cancel` |
| [`@omp-provider-capabilities/kiro-harness`](packages/kiro-harness/) | Shared ACP client | `kiro_spawn`, `kiro_status`, `kiro_cancel` |
| [`@omp-provider-capabilities/kilo-code`](packages/kilo-code/) | Shared ACP client | `kilo_code_spawn`, `kilo_code_status`, `kilo_code_cancel` |
| [`@omp-provider-capabilities/mistral-vibe`](packages/mistral-vibe/) | `vibe-acp` (Mistral Vibe) | `mistral_vibe_spawn`, `mistral_vibe_status`, `mistral_vibe_cancel` |

Antigravity has no package here: OMPv1 supports it natively.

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
| xAI | `xai` | 20% | JSONL file, xAI batch API |
| OpenRouter | `openrouter` | Typically 50% | Inline requests, OpenRouter batch API |
| Qwen | `qwen` | 50% | OpenAI-compatible batch |
| Together AI | `together` | None for chat models | JSONL file, Together batch API |
| Mistral | `mistral` | 50% | JSONL file, batch jobs API |
| Cloudflare | `cloudflare` | N/A | Queue-based async |

Each package registers two tools:

- `<provider>_batch_submit` sends the requests and returns a job id. Every provider except Anthropic and xAI runs one model per batch. If the reply is lost, the outcome is `outcome_unknown`: retrying sends nothing, and the optional `submissionToken` names a submission so that repeating it never bills twice. Nothing is sent unless the job is first written to disk.
- `<provider>_batch_job` takes an `action`: `list`, `status`, `results` or `cancel`. Cancelled and expired batches keep partial results where the provider returns them; OpenRouter returns none for a cancelled batch unless OpenAI ran it.

Jobs, including prompts and results, are saved to `.batch-store.json` in the working directory. Keep that file out of version control.

All batch clients share the same state machine, durable JSON persistence, and eligibility evaluator from `core`.

### Maker SDK / ACP harnesses

Harness adapters wrap **official maker SDKs or ACP CLIs**. They do not replace OMPv1 chat providers.

| Maker | Official surface | Harness package |
|---|---|---|
| Anthropic | `@anthropic-ai/claude-agent-sdk` | `@omp-provider-capabilities/claude-code` |
| OpenAI Codex | `@openai/codex-sdk` | `@omp-provider-capabilities/codex` |
| Google ADK | `@google/adk` | `@omp-provider-capabilities/google-adk` |
| Microsoft | `@microsoft/copilot-sdk` | `@omp-provider-capabilities/copilot` |
| Meta Muse | `@muse-code/sdk` | `@omp-provider-capabilities/muse-code-harness` |
| OpenCode | `@opencode/sdk` | `@omp-provider-capabilities/opencode-harness` |
| xAI / DeepSeek / Kimi / Kiro / Kilo / Mistral Vibe | Maker ACP CLI | `grok-build`, `dsh`, `kimi-code`, `kiro-harness`, `kilo-code`, `mistral-vibe` |
| Google Antigravity | **OMPv1 native** (not this repo) | — |

SDK imports are optional peer dependencies where applicable.

### ACP Protocol Adapters

The `harness` package provides a shared ACP (Agent Client Protocol) client. Each ACP-based harness is a separate package:

| Harness Package | Command | Protocol |
|---|---|---|
| `@omp-provider-capabilities/grok-build` | `grok agent stdio` | ACP (stdio) |
| `@omp-provider-capabilities/dsh` | `dsh acp` | ACP (stdio) |
| `@omp-provider-capabilities/kimi-code` | `kimi acp` | ACP (stdio) |
| `@omp-provider-capabilities/kiro-harness` | `kiro-cli acp` | ACP (stdio) |
| `@omp-provider-capabilities/kilo-code` | `kilo acp` | ACP (stdio) |
| `@omp-provider-capabilities/mistral-vibe` | `vibe-acp` | ACP (stdio) |

ACP requires an active stdio connection — it's for IDE/tool integration, not detached execution. See `packages/harness/README.md` for headless mode alternatives.

### Official MCP SDK

The `core` package uses the official `@modelcontextprotocol/sdk` (v1.32.2) with stdio, SSE, and HTTP transports, plus Zod type safety.

### Settings Auto-Discovery

Most packages declare `omp.settings` in `package.json`. OMPv1's plugin settings UI (⌘,) renders settings automatically. The core `settings-registry.ts` provides programmatic access for slash commands and cross-package configuration. Setting `*.enabled` to `false` removes the tools it covers the next time OMP starts. The order of precedence is: `OMP_PROVIDER_CAPABILITIES_<PACKAGE>_<SETTING>` environment variables, the project's `.omp/plugin-overrides.json`, OMP's plugin settings, and `ompProviderCapabilities.<package>` in `config.yml`. `batch.enabled` and `harness.enabled` directly under `ompProviderCapabilities` turn off every package of that kind. `anonymous.<name>.enabled` is not in that UI, so set it in `config.yml` or with an environment variable.

### Agent loops for your own code

The provider packages export classes such as `DeepSeekAgentSDK` that run a multi-turn tool-calling loop. Tool calls, results and reasoning go back to the provider in its own format, and `result.history` can be passed to the next run, also with another provider. Kiro, Junie and Devin have no public chat API, so their classes report that they are unavailable.

## Provider Coverage

| Provider | Provider Package | Batch | Server Tools | Agent SDK | Harness Package |
|---|---|---|---|---|---|
| Anthropic | `anthropic` | ✓ | Advisor Tool, Tool Search, Programmatic Tools (Watchdog = OMP native) | harness | `claude-code` |
| OpenAI | `openai` | ✓ | Code Interpreter / File Search | harness | `codex` |
| xAI | `xai` | ✓ | Agentic (non-search) | harness | `grok-build` |
| OpenRouter | `openrouter` | ✓ | batch-focused | — | — |
| Qwen | `qwen` | ✓ | — | — | — |
| Together AI | `together` | ✓ | — | — | — |
| Mistral | `mistral` | ✓ | Agents API | — | — |
| Cloudflare | `cloudflare` | ✓ async | — | — | — |
| Microsoft | — | — | — | harness | `copilot` |
| Meta Muse | — | — | — | harness | `muse-code-harness` |
| OpenCode | — | — | — | harness | `opencode-harness` |
| DeepSeek DSH | — | — | — | ACP | `dsh` |
| Kimi Code | — | — | — | ACP | `kimi-code` |
| Kiro | — | — | — | ACP | `kiro-harness` |
| Kilo Code | — | — | — | ACP | `kilo-code` |
| Mistral Vibe | — | — | — | ACP (`vibe-acp`) | `mistral-vibe` |
| Google ADK | — | — | — | harness | `google-adk` |
| Google Antigravity | — | — | — | **OMP native** | — |

## Tests

```bash
bun install
bun test
```

Tests run without real API credentials (`bun test`).

| Test file | Coverage |
|---|---|
| `packages/core/tests/*.test.ts` | Batch state machine, persistence, eligibility, capabilities |
| `packages/harness/tests/harness.test.ts` | Driver contract, types, session manager |
| `packages/harness/tests/protocol/acp.test.ts` | ACP protocol client, JSON-RPC transport |
| `packages/claude-code/tests/*.test.ts` | Claude Code harness adapter |
| `packages/codex/tests/*.test.ts` | Codex harness (`@openai/codex-sdk`) |
| `packages/google-adk/tests/*.test.ts` | Google ADK harness |
| `tests/agent-loops.test.ts` | Tool calls and results sent back by the direct HTTP agents |
| `tests/anonymous-providers*.test.ts` | Opt-in providers that need no account |
| `packages/muse-code-harness/tests/*.test.ts` | Muse Code harness adapter |
| `packages/grok-build/tests/*.test.ts` | Grok Build ACP adapter |
| `packages/copilot/tests/*.test.ts` | Copilot harness adapter |

## Documentation

- [Capability Matrix](docs/research/provider-capabilities/CAPABILITY_MATRIX.md) — Full provider capability analysis
- [Modular Architecture](docs/research/provider-capabilities/MODULAR_ARCHITECTURE.md) — Package structure and design
- [Installation Guide](INSTALLATION.md) — Detailed installation instructions
- [i18n Documentation](docs/i18n/) — Translated docs in Spanish (es, es-do), Portuguese (pt, pt-br), Chinese (zh), Japanese (ja), Korean (ko), German (de), and Turkish (tr). The packages can also [show their messages in your language](INSTALLATION.md#language). Is yours missing? [Request it](https://github.com/blyzer/omp-provider-capabilities/issues/new?template=language_request.yml)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Report security problems [privately](SECURITY.md), not in an issue.

## License

[MIT](LICENSE)
