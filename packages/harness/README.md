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
| **Grok Build** | ACP | `grok agent stdio` | `harness` |
| **DeepSeek Harness** | ACP | `dsh acp` | `harness` |
| **Kimi Code** | ACP | `kimi acp` | `harness` |
| **Kiro** | ACP | `kiro acp` | `harness` |
| **Kilo Code** | ACP | `kilo acp` | `harness` |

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

**When NOT to use ACP adapters:**
- ❌ Detached background execution — use the provider's headless mode instead
- ❌ CI/CD pipelines — use `grok -p` or `dsh --profile headless`
- ❌ Fire-and-forget tasks — use headless mode with `--output-format json`

## Headless Mode Alternatives

For scenarios that don't require real-time streaming:

| Provider | Headless Command | Output |
|---|---|---|
| **Grok Build** | `grok -p "prompt" --output-format json` | Single JSON result |
| **Grok Build** | `grok -p "prompt" --output-format streaming-json` | NDJSON stream |
| **DeepSeek** | `dsh --profile headless "job" --json` | NDJSON events |
| **DeepSeek** | `dsh --profile headless "job" --session-id <id>` | Resume session |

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
