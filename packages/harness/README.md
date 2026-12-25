# @omp-provider-capabilities/harness

Shared harness infrastructure — driver contract, normalized event types, session management, protocol clients, and harness adapters.

## What this package provides

### Core Infrastructure

- **`HarnessDriver`** — Unified interface for controlling external coding agents
- **`HarnessCapabilities`** — Capability model for feature detection
- **`HarnessSession`** — Session lifecycle and state management
- **`HarnessEvent`** — Normalized event types across all protocols
- **`HarnessAdapterBase`** — Event log behind every adapter: `events()` can be read at any time and always ends; `status()` gets the answer from it
- **`SessionManager`** — Session tracking, state transitions, usage accumulation

### Protocol Layer

- **`AcpClient`** — Client for ACP (Agent Client Protocol) version 1 over stdio
- **`AcpHarnessAdapter`** — A complete adapter for any agent with an ACP command; the ACP packages below only name the command
- **`JsonRpcTransport`** — JSON-RPC 2.0 transport layer for stdio communication

### Individual Harness Adapter Packages

Each harness adapter is now a separate independently installable package. Install only what you need:

| Harness | Package | Protocol |
|---|---|---|
| **Claude Code** | `@omp-provider-capabilities/claude-code` | SDK (@anthropic-ai/claude-agent-sdk) |
| **OpenAI Codex** | `@omp-provider-capabilities/codex` | Maker SDK `@openai/codex-sdk` (transitional `@openai/agents`) |
| **Google ADK** | `@omp-provider-capabilities/google-adk` | SDK (`@google/adk`) |
| **GitHub Copilot** | `@omp-provider-capabilities/copilot` | SDK (@microsoft/copilot-sdk) |
| **Muse Code** | `@omp-provider-capabilities/muse-code-harness` | SDK (@muse-code/sdk) |
| **OpenCode** | `@omp-provider-capabilities/opencode-harness` | SDK (@opencode/sdk) |
| **Grok Build** | `@omp-provider-capabilities/grok-build` | ACP (shared client) |
| **DeepSeek Harness** | `@omp-provider-capabilities/dsh` | ACP (shared client) |
| **Kimi Code** | `@omp-provider-capabilities/kimi-code` | ACP (shared client) |
| **Kiro** | `@omp-provider-capabilities/kiro-harness` | ACP (shared client) |
| **Kilo Code** | `@omp-provider-capabilities/kilo-code` | ACP (shared client) |
| **Mistral Vibe** | `@omp-provider-capabilities/mistral-vibe` | ACP (`vibe-acp`) |

Each harness package registers 3 OMP tools automatically: `*_spawn`, `*_status`, `*_cancel`.

## Important: ACP Adapters Require Active stdio Connection

**ACP-based adapters are not detached services.** They require the orchestrator (OMP) to maintain an active stdio connection to the agent process. This is by design — ACP is the Agent Client Protocol, intended for IDE-to-agent integration where the parent process manages the agent's lifecycle.

**What this means:**
- The agent process runs as a child of the orchestrator
- If the orchestrator dies, the agent process is terminated
- The agent cannot run independently as a background service
- Streaming events flow through stdio in real-time

**When to use ACP adapters:**
- ✅ IDE integration (editor drives the agent)
- ✅ Tool integration (another tool orchestrates the agent)
- ✅ Real-time streaming with live steering
- ✅ Multi-turn interactive sessions

**When NOT to use ACP stdio adapters:**
- ❌ Detached background execution — use the provider's headless or WebSocket server mode
- ❌ CI/CD pipelines — use `grok -p` or `dsh --profile headless`
- ❌ Fire-and-forget tasks — use headless mode with `--output-format json`
- ❌ Agent should outlive orchestrator — use `grok agent serve` (WebSocket server mode)

## Headless and Server Mode Alternatives

For scenarios that don't require real-time stdio streaming:

| Provider | Mode | Command | Output |
|---|---|---|---|
| **Grok Build** | Headless | `grok -p "prompt" --output-format json` | Single JSON result |
| **Grok Build** | Headless streaming | `grok -p "prompt" --output-format streaming-json` | NDJSON stream |
| **Grok Build** | WebSocket server | `grok agent serve --bind 127.0.0.1:2419 --secret <token>` | Persistent server |
| **Grok Build** | WebSocket relay | `grok agent headless --grok-ws-url wss://relay` | Remote access |
| **DeepSeek** | Headless | `dsh --profile headless "job" --json` | NDJSON events |
| **DeepSeek** | Headless resume | `dsh --profile headless "job" --session-id <id>` | Resume session |

## Why no CLI wrapper adapters?

The original 23 CLI wrapper adapters were removed because they were subprocess-based CLI wrappers that duplicated what OMP already provides natively via direct API integrations:

| Provider | OMPv1 Native | Lines | What it does |
|---|---|---|---|
| **Cursor** | `cursor.ts` | 7,599 | Full protobuf API, HTTP/2 bidi streams, MCP tools |
| **Devin** | `devin.ts` | 906 | Protobuf-based API, JWT auth, Connect protocol |
| **Antigravity** | `antigravity-cli.ts` | ~600 | ACP sessions, credential staging, conversations |

Our CLI wrappers were strictly less capable than OMP's native providers. The remaining ACP adapters use a standardized protocol rather than parsing CLI output.

## Installation

This is a library: it holds the driver interface and the ACP and headless clients for the other packages, and it is not an OMP extension. The packages that need it install it themselves. To use it in your own code:

```sh
npm install @omp-provider-capabilities/harness
```

## License

MIT
