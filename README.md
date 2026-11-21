# OMP Provider Capabilities

Modular OMPv1 extension for provider-native features, batch execution, credential resolution, multi-harness orchestration with sandboxing, and agent interoperability protocols.

**11 packages** · **20 harness adapters** · **4 sandbox providers** · **160 tests passing**

## Packages

| Package | Description |
|---|---|
| [`@omp-provider-capabilities/core`](packages/core/) | Shared infrastructure: batch state machine, persistence, eligibility, credential resolver, capability registry, A2A/ACP/MCP protocols, Agent SDK registry |
| [`@omp-provider-capabilities/keychain`](packages/keychain/) | macOS Keychain credential adapter (Swift Security.framework) |
| [`@omp-provider-capabilities/anthropic`](packages/anthropic/) | Anthropic: batch, Advisor Tool, Tool Search, Agent SDK wrapper |
| [`@omp-provider-capabilities/openai`](packages/openai/) | OpenAI: batch, server-side tools (Code Interpreter, Web Search, File Search), Agent SDK wrapper |
| [`@omp-provider-capabilities/xai`](packages/xai/) | xAI: batch, agentic tools (web browse, X search, code execution), Agent SDK wrapper |
| [`@omp-provider-capabilities/openrouter`](packages/openrouter/) | OpenRouter: batch, server tools (shell, web search) |
| [`@omp-provider-capabilities/qwen`](packages/qwen/) | Qwen/Alibaba: batch (OpenAI-compatible) |
| [`@omp-provider-capabilities/together`](packages/together/) | Together AI: batch (OpenAI-compatible) |
| [`@omp-provider-capabilities/mistral`](packages/mistral/) | Mistral: batch, Agents API (code execution, web search), Agent SDK wrapper |
| [`@omp-provider-capabilities/cloudflare`](packages/cloudflare/) | Cloudflare Workers AI: async batch (queue-based) |
| [`@omp-provider-capabilities/harness`](packages/harness/) | Multi-harness orchestration: 20 adapters, sandboxing, AI SDK compatibility |

## Installation in OMPv1

This extension loads through OMPv1's extension system. There are **five ways** to install:

### Method 0: omppackages.com (Public Catalog)

Browse [omppackages.com](https://omppackages.com) to discover and install packages. The catalog auto-discovers packages published to npm with OMP-related keywords. Once published, all 11 packages appear automatically:

```bash
# Install directly from npm via OMP's plugin manager
omp plugin install @omp-provider-capabilities/harness
omp plugin install @omp-provider-capabilities/anthropic
```

### Method 1: User-level (recommended for personal use)

Place the extension in your OMP agent directory:

```bash
# Clone the extension
git clone https://github.com/blyzer/omp-provider-capabilities.git
cd omp-provider-capabilities/omp1
bun install

# Link to your OMP extensions directory
ln -s $(pwd) ~/.omp/agent/extensions/omp-provider-capabilities
```

OMPv1 auto-discovers `.ts` and `.js` files in `~/.omp/agent/extensions/`. The extension's `package.json` with `omp.extensions` manifest tells OMP which entry points to load.

### Method 2: Direct Symlink (fastest for local development)

The fastest way to get started locally:

```bash
cd ~/repositories/omp-provider-capabilities/omp1
bash scripts/install.sh user
```

This symlinks all 11 packages to `~/.omp/agent/extensions/` where OMPv1 auto-discovers them.

### Method 3: Project-level (for team projects)

```bash
# Clone into your project
cd /path/to/project
git clone https://github.com/blyzer/omp-provider-capabilities.git .omp/extensions/omp-provider-capabilities
cd .omp/extensions/omp-provider-capabilities
bun install
```

OMPv1 discovers extensions in `<project>/.omp/extensions/`.

### Method 4: Configured path in settings

Add the extension path to your OMP config:

```yaml
# ~/.omp/agent/config.yml
extensions:
  - /path/to/omp-provider-capabilities/omp1
```

Or in project settings:

```json
// <project>/.omp/settings.json
{
  "extensions": ["./omp-provider-capabilities/omp1"]
}
```

### Method 5: CLI flag (temporary/testing)

```bash
omp -e /path/to/omp-provider-capabilities/omp1
```

### How OMPv1 Detects the Extension

OMPv1 scans extension directories for:
1. `package.json` with `omp.extensions` or `pi.extensions` manifest → uses declared entries
2. `index.ts` or `index.js` → loads as the entry point
3. One-level scan for `.ts`/`.js` files and subdirectories with `index.ts`/`index.js`

The extension uses the `package.json` manifest approach. Each package in `packages/` is an independent extension that OMP loads separately.

### Verify Installation

After installing, verify the extension loaded:

```
/extensions
```

You should see entries from `omp-provider-capabilities` packages. The harness tools will be available as LLM-callable tools, and slash commands will be registered.

## System Requirements

### Required
- **OMPv1** — The extension runs inside OMPv1's extension runtime
- **Node.js 18+** or **Bun** — For development and building
- **TypeScript 5.6+** — For type checking

### Optional (for full harness orchestration)
- **OVNFS** — OMP1's copy-on-write filesystem isolation (auto-detected). Install as part of OMP1 or set `OVNFS_PATH` environment variable.
- **VibeMon** or **E2B** — MicroVM execution isolation for production use. VibeMon (`stencil-hq/vibemon`) is E2B-compatible and created by the OMP team. Set `E2B_API_URL` to point to your VibeMon instance.
- **Harness CLIs** — Each harness adapter requires the corresponding CLI tool installed and on PATH:
  - `claude` (Claude Code)
  - `codex` (OpenAI Codex App Server)
  - `dsh` (DeepSeek Harness)
  - `devin` (Devin AI)
  - `qwen` (Qwen Code)
  - `kilo` (Kilo Code)
  - `kimi` (Kimi Code)
  - `vibe` (Mistral Vibe)
  - `hermes` (Hermes Agent)
  - And others — see the harness table below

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

### Credential Resolution

Multi-source credential resolver with adapter pattern:

1. Environment variables
2. OMP stored credentials
3. macOS Keychain (via `keychain` package)

```typescript
import { CredentialResolver } from "@omp-provider-capabilities/core";
import { KeychainCredentialAdapter } from "@omp-provider-capabilities/keychain";

const resolver = new CredentialResolver();
resolver.addAdapter(new KeychainCredentialAdapter());
const creds = await resolver.resolveForProvider("anthropic");
```

### Agent Interoperability Protocols

The `core` package includes implementations for cross-agent communication:

- **A2A** (Agent-to-Agent) — Linux Foundation v1.0 agent delegation
- **ACP** (Agent Client Protocol) — IDE-agent JSON-RPC 2.0 communication
- **MCP** (Model Context Protocol) — Tool sharing between agents
- **Agent SDK Registry** — Unified wrapper for provider-native agent frameworks

### Provider Agent SDK Wrappers

Each provider package with a native Agent SDK includes a wrapper with graceful HTTP fallback:

| Provider | SDK Package | Fallback |
|---|---|---|
| Anthropic | `@anthropic-ai/claude-agent-sdk` | Direct HTTP |
| OpenAI | `@openai/agents` | Direct HTTP |
| Mistral | `@mistralai/mistralai` | Direct HTTP |
| xAI | `@xai-official/sdk` | Direct HTTP |

SDK imports are optional peer dependencies — the extension compiles and runs without them.

## Harness Orchestration

The `harness` package enables OMPv1 to orchestrate **20 external coding-agent harnesses** through their native control interfaces, with sandboxed execution and AI SDK compatibility.

### Supported Harnesses (20)

| Harness | Protocol | Session | Streaming | Cancellation | Resumption |
|---|---|---|---|---|---|
| **OMP/Pi RPC** | JSONL stdio | ✓ | ✓ | ✓ | ✓ |
| **Claude Code** | Structured CLI | ✓ | ✓ | ✓ | ✓ |
| **Codex App Server** | JSON-RPC HTTP + SSE | ✓ | ✓ SSE | ✓ | ✓ |
| **OpenCode** | HTTP/SSE REST API | ✓ | ✓ SSE | ✓ | ✓ |
| **DSH (DeepSeek)** | Headless CLI NDJSON | ✓ | ✓ | ✓ | ✓ |
| **Devin AI** | ACP stdio + REST | ✓ | ✓ | ✓ | ✓ |
| **Qwen Code** | Structured CLI | ✓ | ✓ | ✓ | ✓ |
| **Kiro** | ACP stdio | ✓ | ✓ | ✓ | ✓ |
| **Kilo Code** | ACP stdio | ✓ | ✓ | ✓ | ✓ |
| **Kimi Code** | CLI + ACP | ✓ | ✓ | ✓ | ✓ |
| **Mistral Vibe** | Structured CLI | ✓ | ✓ | ✓ | ✓ |
| **Hermes Agent** | REST API + SSE | ✓ | ✓ SSE | ✓ | ✓ |
| **Xiaomi MiMo Code** | Structured CLI | ✓ | ✓ | ✓ | ✓ |
| **Command Code** | Structured CLI | ✓ | ✓ | ✓ | ✓ |
| **Cline** | Structured CLI | ✓ | ✓ | ✓ | ✓ |
| **Cursor** | Headless CLI | ✓ | ✓ | ✓ | ✓ |
| **Deep Agents** | Python CLI | ✓ | ✓ | ✓ | ✓ |
| **fx (Vercel Labs)** | CLI + ACP | ✓ | ✓ | ✓ | ✓ |
| **GitHub Copilot** | Headless CLI | ✓ | ✓ | ✓ | ✓ |
| **Grok Build** | CLI + ACP | ✓ | ✓ | ✓ | ✓ |

### Sandbox Isolation

The harness package provides **4 sandbox providers** for isolated execution:

| Sandbox | Isolation Type | Use Case |
|---|---|---|
| **JustBashSandbox** | Path restrictions | Local development, no VM overhead |
| **OvnfsSandbox** | Copy-on-write filesystem | OMP1-native filesystem isolation |
| **VercelSandbox** | VM isolation | Production use (optional peer dep) |
| **E2B/VibeMon Sandbox** | MicroVM isolation | Self-hosted or cloud execution |

**Two-layer isolation**: OVNFS (filesystem) + VibeMon/E2B (execution) provides full isolation equivalent to Vercel AI SDK harness.

```typescript
import { HarnessRegistry, Orchestrator, createSandbox } from "@omp-provider-capabilities/harness";

const registry = new HarnessRegistry();
registry.register(new ClaudeCodeAdapter());
registry.register(new CodexAppServerAdapter());

// With sandbox isolation
const orchestrator = new Orchestrator(registry, {
  sandboxConfig: { provider: "just-bash", workspacePath: "/path/to/project" },
});

const session = await orchestrator.spawn({
  harness: "claude-code",
  task: "Refactor the auth module",
  model: "claude-sonnet-4-20250514",
});

// Stream normalized events
for await (const event of orchestrator.events(session)) {
  console.log(event.type, event);
}

// Cancel
await orchestrator.cancel(session);
```

### AI SDK Compatibility

The `AISDKHarnessAgent` wrapper converts harness events to AI SDK-compatible streams for React integration:

```typescript
import { AISDKHarnessAgent } from "@omp-provider-capabilities/harness";

const agent = new AISDKHarnessAgent(orchestrator, { harness: "claude-code" });

// Compatible with useChat() React hook
const result = await agent.stream({ prompt: "Refactor the auth module" });
```

### Extension Tools and Commands

The harness package registers with OMP's ExtensionAPI:

**LLM-callable tools:**
- `harness_spawn` — Start a task on a harness
- `harness_list` — List available harnesses
- `harness_status` — Get session status
- `harness_cancel` — Cancel a running session

**Slash commands:**
- `/harness list` — Show available harnesses and capabilities
- `/harness status` — Show active sessions

## Architecture

```
packages/
├── core/                         # Shared infrastructure
│   ├── batch/                    # State machine, persistence, eligibility
│   ├── credentials/              # Multi-source credential resolver
│   ├── providers/                # Capability registry (14 providers)
│   ├── features/                 # Beta features registry
│   ├── a2a.ts                    # Agent-to-Agent protocol
│   ├── acp.ts                    # Agent Client Protocol
│   ├── mcp.ts                    # Model Context Protocol client
│   └── agent-sdk.ts              # Unified Agent SDK interface
│
├── keychain/                     # macOS Keychain adapter
├── anthropic/                    # Anthropic provider + Agent SDK
├── openai/                       # OpenAI provider + Agent SDK
├── xai/                          # xAI provider + Agent SDK
├── openrouter/                   # OpenRouter provider
├── qwen/                         # Qwen provider
├── together/                     # Together AI provider
├── mistral/                      # Mistral provider + Agent SDK
├── cloudflare/                   # Cloudflare provider
│
└── harness/                      # Multi-harness orchestration
    ├── adapter/                  # 20 harness-specific adapters
    │   ├── omp-rpc.ts            # OMP/Pi JSONL stdio
    │   ├── claude-code.ts        # Claude Code CLI
    │   ├── codex-app-server.ts   # Codex JSON-RPC HTTP
    │   ├── opencode.ts           # OpenCode HTTP/SSE
    │   ├── dsh.ts                # DeepSeek headless CLI
    │   ├── devin.ts              # Devin ACP + REST
    │   ├── qwen-code.ts          # Qwen Code CLI
    │   ├── kiro.ts               # Kiro ACP
    │   ├── kilo-code.ts          # Kilo Code ACP
    │   ├── kimi-code.ts          # Kimi CLI + ACP
    │   ├── mistral-vibe.ts       # Mistral Vibe CLI
    │   ├── hermes-agent.ts       # Hermes REST API
    │   ├── mimo-code.ts          # Xiaomi MiMo CLI
    │   ├── command-code.ts       # Command Code CLI
    │   ├── cline.ts              # Cline CLI
    │   ├── cursor.ts             # Cursor headless
    │   ├── deepagents.ts         # Deep Agents CLI
    │   ├── fx.ts                 # fx CLI + ACP
    │   ├── github-copilot.ts     # GitHub Copilot CLI
    │   └── grok-build.ts         # Grok Build CLI + ACP
    ├── sandbox/                  # 4 sandbox providers
    │   ├── just-bash.ts          # Path restriction sandbox
    │   ├── ovnfs.ts              # OMP1 CoW filesystem
    │   ├── vercel.ts             # Vercel VM sandbox
    │   └── e2b.ts                # E2B/VibeMon microVM
    ├── driver.ts                 # HarnessDriver contract
    ├── registry.ts               # Capability-based selection
    ├── session.ts                # Session management
    ├── orchestrator.ts           # Multi-harness coordination
    ├── sandbox.ts                # SandboxSession interface
    ├── ai-sdk.ts                 # AI SDK compatibility wrapper
    ├── ai-sdk-types.ts           # AI SDK-compatible types
    └── extension.ts              # OMP ExtensionAPI integration
```

## Provider Coverage

| Provider | Package | Batch | Server Tools | Agent SDK |
|---|---|---|---|---|
| Anthropic | `anthropic` | ✓ | ✓ Advisor, Tool Search | ✓ |
| OpenAI | `openai` | ✓ | ✓ Code Interpreter, Web Search | ✓ |
| xAI | `xai` | ✓ | ✓ Agentic tools | ✓ |
| OpenRouter | `openrouter` | ✓ | ✓ Server tools | — |
| Qwen | `qwen` | ✓ | — | — |
| Together AI | `together` | ✓ | — | — |
| Mistral | `mistral` | ✓ | ✓ Agents API | ✓ |
| Cloudflare | `cloudflare` | ✓ async | — | — |

## Tests

```bash
bun install
bun test
```

**Results:** 160 tests across 6 files, all passing. Tests run without real API credentials.

| Test file | Coverage |
|---|---|
| `tests/capabilities.test.ts` | Provider registry, batch eligibility, model compatibility |
| `tests/batch.test.ts` | State machine transitions, persistence CRUD, status counts |
| `tests/credentials.test.ts` | Env var resolution, OAuth detection, secret safety |
| `tests/eligibility.test.ts` | Batch eligibility evaluation, deadline/budget warnings |
| `tests/beta-features.test.ts` | Feature registry, enable/disable, native change requirements |
| `packages/harness/tests/harness.test.ts` | 20 harness adapters, sandbox providers, AI SDK, registry, session manager |

## RFCs

- [RFC A: Unified Extension Configuration](docs/research/provider-capabilities/RFC_A_Unified_Configuration.md) — Settings schema, credential profiles, Keychain API.
- [RFC B: Native Batch API](docs/research/provider-capabilities/RFC_B_Native_Batch_API.md) — Header injection, body mutation, server-side tools.
- [Modular Architecture Design](docs/research/provider-capabilities/MODULAR_ARCHITECTURE.md) — Package structure and migration plan (implemented).

## Capability Matrix

Full provider capability analysis at [CAPABILITY_MATRIX.md](docs/research/provider-capabilities/CAPABILITY_MATRIX.md).

## License

Same as OMPv1.
