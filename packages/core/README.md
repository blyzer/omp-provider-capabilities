# @omp-provider-capabilities/core

Shared infrastructure for OMP provider capabilities.

## Features

- **Batch Execution**: State machine, persistence, eligibility evaluation, OpenAI-compatible batch client
- **Credential Eligibility**: Thin env var checker for batch API readiness (OMP handles auth natively)
- **Capability Registry**: Provider capability metadata and discovery
- **Agent SDK**: Unified wrapper for provider-native agent frameworks
- **MCP SDK**: Re-exports official `@modelcontextprotocol/sdk` with convenience functions
- **Beta Features**: Provider beta configuration management
- **Settings**: Read the settings each package declares, wherever the user set them

**Note**: OMPv1 already provides comprehensive auth (18,000+ lines), isolation, session management, and tool registration. This package only adds capabilities OMP doesn't have.

## Installation

This is a library: it holds settings, batch jobs and agent loops for the other packages, and it is not an OMP extension. The packages that need it install it themselves. To use it in your own code:

```sh
npm install @omp-provider-capabilities/core
```

## License

MIT
