# @omp-provider-capabilities/harness

Shared harness infrastructure — driver contract, normalized event types, and session management.

**All CLI adapter wrappers have been removed.** They were subprocess-based CLI wrappers that duplicated what OMP already provides natively via direct API integrations (cursor.ts at 7,599 lines, devin.ts at 906 lines, antigravity-cli.ts at ~600 lines, etc.).

This package provides only the shared types and interfaces that could be used by future non-CLI integrations:

- **`HarnessDriver`** — Unified interface for controlling external coding agents
- **`HarnessCapabilities`** — Capability model for feature detection
- **`HarnessSession`** — Session lifecycle and state management
- **`HarnessEvent`** — Normalized event types across all protocols
- **`SessionManager`** — Session tracking, state transitions, usage accumulation

## Why no harness adapters?

Every harness adapter was a CLI wrapper — it spawned a subprocess, sent a prompt, and parsed JSON output. OMP already has direct API integrations for all providers that are far more capable:

| Provider | OMPv1 Native | Lines | What it does |
|---|---|---|---|
| **Cursor** | `cursor.ts` | 7,599 | Full protobuf API, HTTP/2 bidi streams, MCP tools |
| **Devin** | `devin.ts` | 906 | Protobuf-based API, JWT auth, Connect protocol |
| **Antigravity** | `antigravity-cli.ts` | ~600 | ACP sessions, credential staging, conversations |

Our CLI wrappers were strictly less capable than OMP's native providers.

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
