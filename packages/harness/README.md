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
| **DeepSeek Harness** | ACP (stdio) | `dsh --profile acp` | `harness` |
| **Kimi Code** | ACP (stdio) | `kimi acp` | `harness` |
| **Kiro** | ACP (stdio) | `kiro acp` | `harness` |
| **Kilo Code** | ACP (stdio) | `kilo acp` | `harness` |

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
- ❌ Detached background execution — use the provider's headless or server mode
- ❌ CI/CD pipelines — use headless mode
- ❌ Fire-and-forget tasks — use headless mode
- ❌ Agent should outlive orchestrator — use server mode where available

## Additional Native Modes per Harness

Each harness supports additional execution modes beyond ACP stdio. These are documented here for reference but are not yet implemented as harness adapters.

### Grok Build Additional Modes

Grok Build supports 5 execution modes. Evidence: [xai-org/grok-build](https://github.com/xai-org/grok-build/blob/main/crates/codegen/xai-grok-pager/docs/user-guide/15-agent-mode.md)

| Mode | Command | Use Case |
|---|---|---|
| **Headless** | `grok -p "prompt" --output-format json` | One-shot scripts, CI/CD |
| **Headless streaming** | `grok -p "prompt" --output-format streaming-json` | NDJSON event stream |
| **WebSocket server** | `grok agent serve --bind 127.0.0.1:2419 --secret <token>` | Persistent server; survives client reconnects |
| **WebSocket relay** | `grok agent headless --grok-ws-url wss://relay` | Remote access via relay server |

### DeepSeek Harness Additional Modes

DSH supports multiple profiles beyond ACP. Evidence: [deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness/blob/master/apps/cli/README.md)

| Mode | Command | Use Case |
|---|---|---|
| **Headless** | `dsh --profile headless "job"` | One-shot task, prints final answer and exits |
| **Headless JSON** | `dsh --profile headless "job" --json` | NDJSON event stream for scripts |
| **Headless resume** | `dsh --profile headless "job" --session-id <id>` | Resume previous session |
| **SDK** | `dsh --profile sdk` | JSON-RPC over stdio for programmatic control (TypeScript/Python SDK available) |
| **SDK minimal** | `dsh --profile sdk-minimal` | Standalone minimal agent tree via JSON-RPC |
| **Web UI** | `dsh web` | Local web interface at localhost:3080 |

The SDK mode (`dsh --profile sdk`) is a JSON-RPC stdio server that can be driven by the official TypeScript SDK (`@deepseek-ai/dsh-sdk-client`) or Python SDK (`deepseek-harness-sdk`). This is richer than ACP — it provides session management, tool calls, and streaming events via a dedicated protocol.

### Kimi Code Additional Modes

Kimi Code supports a local server with REST + WebSocket API. Evidence: [Kimi Code Docs](https://www.kimi.com/code/docs/en/kimi-code-cli/reference/kimi-command.html)

| Mode | Command | Use Case |
|---|---|---|
| **Headless** | `kimi -p "prompt"` | One-shot task without TUI |
| **Headless JSON** | `kimi -p "prompt" --output-format json` | Single JSON result for scripts |
| **Web server** | `kimi web` | Local REST + WebSocket API server with web UI |
| **Web server (no browser)** | `kimi web --no-open` | Server without opening browser |
| **Web server (custom port)** | `kimi web --port 58628` | Server on specific port |

The `kimi web` mode starts a local server exposing `/api/v1` (REST) and `/api/v1/ws` (WebSocket) endpoints. The server requires bearer token authentication and supports session management, streaming, and tool approvals via the API. OpenAPI spec available at `/openapi.json`, AsyncAPI at `/asyncapi.json`.

### Kiro Additional Modes

Kiro CLI supports headless mode for CI/CD pipelines. Evidence: [Kiro Docs](https://kiro.dev/docs/cli/headless)

| Mode | Command | Use Case |
|---|---|---|
| **Headless** | `kiro-cli chat --no-interactive "prompt"` | One-shot task, prints response and exits |
| **Headless stdin** | `echo "prompt" \| kiro-cli chat --no-interactive` | Pipe prompt via stdin |
| **Headless read-only** | `kiro-cli chat --no-interactive --trust-tools=read,grep "prompt"` | CI/CD code reviews |

Headless mode requires `KIRO_API_KEY` environment variable. It runs the same agents and tools as the interactive CLI but without a terminal session. Suitable for CI/CD pipelines, cron jobs, and automated workflows.

### Kilo Code Additional Modes

Kilo Code supports a headless server with attach capability. Evidence: [Kilo Code Docs](https://kilo.ai/docs/code-with-ai/platforms/cli)

| Mode | Command | Use Case |
|---|---|---|
| **Headless run** | `kilo run "message" --format json` | One-shot task with JSON output |
| **Headless run (auto-approve)** | `kilo run "message" --auto` | CI/CD with auto-approval |
| **Server** | `kilo serve` | Headless server for API access |
| **Server (custom port)** | `kilo serve --port 3571` | Server on specific port |
| **Attach** | `kilo attach <url>` | Attach to running server |
| **Remote relay** | `kilo remote` | Real-time remote relay via gateway |

The `kilo serve` mode starts a headless server that can be attached to via `kilo attach` or API calls. Multiple clients can attach to the same server instance. The server supports mDNS discovery (`--mdns`) and CORS configuration (`--cors`).

### OpenCode Additional Modes

OpenCode supports headless server and web UI modes. Evidence: [OpenCode Docs](https://www.opencode.asia/cli)

| Mode | Command | Use Case |
|---|---|---|
| **Headless run** | `opencode run "prompt"` | One-shot task |
| **Headless run (JSON)** | `opencode run "prompt" --format json` | Machine-readable output |
| **Headless run (stdin)** | `echo "prompt" \| opencode run` | Pipe prompt via stdin |
| **Server** | `opencode serve` | Headless HTTP server for API access |
| **Server (custom port)** | `opencode serve --port 4096` | Server on specific port |
| **Web UI** | `opencode web` | Headless server with web interface |
| **Attach** | `opencode run --attach <url>` | Attach to running server |

The `opencode serve` mode starts an HTTP server with OpenAPI spec at `/doc`. The official JS/TS SDK (`@opencode/sdk`) can connect to this server for programmatic control. The server supports basic auth via `OPENCODE_SERVER_PASSWORD` environment variable.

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
| **DeepSeek** | SDK | `dsh --profile sdk` | JSON-RPC stdio (official SDK available) |
| **DeepSeek** | Web UI | `dsh web` | Local web interface |
| **Kimi Code** | Headless | `kimi -p "prompt"` | One-shot result |
| **Kimi Code** | Web server | `kimi web` | REST + WebSocket API |
| **Kiro** | Headless | `kiro-cli chat --no-interactive "prompt"` | One-shot result |
| **Kilo Code** | Headless run | `kilo run "message" --format json` | JSON output |
| **Kilo Code** | Server | `kilo serve` | Headless server for API |
| **Kilo Code** | Attach | `kilo attach <url>` | Connect to running server |
| **OpenCode** | Headless run | `opencode run "prompt"` | One-shot result |
| **OpenCode** | Server | `opencode serve` | HTTP API server |
| **OpenCode** | Web UI | `opencode web` | Server with web interface |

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
