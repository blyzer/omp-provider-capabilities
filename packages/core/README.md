# @omp-provider-capabilities/core

Shared infrastructure for OMP provider capabilities.

## Features

- **Batch Execution**: State machine, persistence, eligibility evaluation, OpenAI-compatible batch client
- **Credential Resolution**: Pluggable credential adapters (env vars, OMP stored credentials, macOS Keychain)
- **Capability Registry**: Provider capability metadata and discovery
- **Agent SDK**: Unified wrapper for provider-native agent frameworks
- **Beta Features**: Provider beta configuration management
- **Settings**: Auto-discovery settings registry with i18n support

## Split Packages (Category-Based)

To reduce memory consumption, protocol capabilities have been split into separate packages. Install only what you need:

| Capability | Package | Category |
|---|---|---|
| **A2A Protocol** | `@omp-provider-capabilities/a2a` | Agent Interoperability (Cat 9) |
| **ACP** | `@omp-provider-capabilities/acp` | Agent Interoperability (Cat 9) |
| **MCP** | `@omp-provider-capabilities/mcp` | Agent Interoperability (Cat 9) |
| **Sandbox** | `@omp-provider-capabilities/sandbox` | Agent Harnesses (Cat 7) |
| **AI SDK** | `@omp-provider-capabilities/ai-sdk` | Agent SDKs (Cat 8) |

The core package still re-exports these for backward compatibility (marked `@deprecated`), but installing the dedicated packages avoids loading unused code.

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/core
```

Install from GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/core
```

Link a local checkout:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/core
```

Load the extension source for one invocation:

```sh
omp -e /path/to/omp-provider-capabilities/packages/core/src/index.ts
```

## License

MIT
