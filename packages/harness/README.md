# @omp-provider-capabilities/harness

Shared harness infrastructure — driver contract, normalized event types, session management, protocol clients, and harness adapters.

## What this package provides

### Core Infrastructure

- **`HarnessDriver`** — Unified interface for controlling external coding agents
- **`HarnessCapabilities`** — Capability model for feature detection
- **`HarnessSession`** — Session lifecycle and state management
- **`HarnessEvent`** — Normalized event types across all protocols
- **`SessionManager`** — Session tracking, state transitions, usage accumulation

### Protocol Layer

- **`AcpClient`** — Shared ACP (Agent Client Protocol) client for JSON-RPC 2.0 over stdio
- **`JsonRpcTransport`** — JSON-RPC 2.0 transport layer for stdio communication

### ACP-Based Harness Adapters

These adapters use the Agent Client Protocol (ACP) — a standardized protocol for IDE-to-agent communication. They spawn the provider's CLI as a subprocess and communicate via JSON-RPC over stdio.

| Adapter | Protocol | Command | Package |
|---|---|---|---|
| **Grok Build** | ACP (stdio) | `grok agent stdio` | `harness` |
| **DeepSeek Harness** | ACP | `dsh acp` | `harness` |
| **Kimi Code** | ACP | `kimi acp` | `harness` |
| **Kiro** | ACP | `kiro acp` | `harness` |
| **Kilo Code** | ACP | `kilo acp` | `harness` |

### Grok Build Additional Modes

Grok Build supports additional execution modes beyond ACP stdio. These are documented here for reference but not yet implemented as harness adapters:

| Mode | Command | Use Case |
|---|---|---|
| **Headless** | `grok -p "prompt" --output-format json` | One-shot scripts, CI/CD |
| **Headless streaming** | `grok -p "prompt" --output-format streaming-json` | NDJSON event stream |
| **WebSocket server** | `grok agent serve --bind 127.0.0.1:2419 --secret <token>` | Persistent server; survives client reconnects |
| **WebSocket relay** | `grok agent headless --grok-ws-url wss://relay` | Remote access via relay server |

The WebSocket server mode (`grok agent serve`) is a persistent server that maintains state across client reconnects. Clients connect over WebSocket and authenticate with a secret token. This is suitable for detached execution scenarios where the agent should outlive the orchestrator process.

### SDK-Based Harness Adapter

| Adapter | Protocol | Package |
|---|---|---|
| **OpenCode** | HTTP SDK | `harness` |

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

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/harness
```

Install from GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/harness
```

Link a local checkout:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/harness
```

Load the extension source for one invocation:

```sh
omp -e /path/to/omp-provider-capabilities/packages/harness/src/index.ts
```

## License

MIT
