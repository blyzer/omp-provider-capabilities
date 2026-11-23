# @omp-provider-capabilities/core

Shared infrastructure for OMP provider capabilities.

## Features

- **Batch Execution**: State machine, persistence, eligibility evaluation, OpenAI-compatible batch client
- **Credential Resolution**: Pluggable credential adapters (env vars, OMP stored credentials, macOS Keychain)
- **Capability Registry**: Provider capability metadata and discovery
- **A2A Protocol**: Cross-provider agent delegation (Linux Foundation Agent-to-Agent v1.0)
- **ACP**: Agent Client Protocol for IDE-agent communication (JSON-RPC 2.0)
- **MCP**: Model Context Protocol client for tool sharing between agents
- **Agent SDK**: Unified wrapper for provider-native agent frameworks
- **Beta Features**: Provider beta configuration management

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
