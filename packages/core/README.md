# @omp-provider-capabilities/core

Shared infrastructure for OMP provider capabilities.

## Features

- **Batch Execution**: State machine, persistence, eligibility evaluation, OpenAI-compatible batch client
- **Credential Eligibility**: Thin env var checker for batch API readiness (OMP handles auth natively)
- **Capability Registry**: Provider capability metadata and discovery
- **Agent SDK**: Unified wrapper for provider-native agent frameworks
- **MCP SDK**: Re-exports official `@modelcontextprotocol/sdk` with convenience functions
- **Beta Features**: Provider beta configuration management
- **Settings**: Auto-discovery settings registry with i18n support

**Note**: OMPv1 already provides comprehensive auth (18,000+ lines), isolation, session management, and tool registration. This package only adds capabilities OMP doesn't have.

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
