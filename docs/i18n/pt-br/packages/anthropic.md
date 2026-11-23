# @omp-provider-capabilities/anthropic

Anthropic provider features for OMP: batch execution, direct HTTP tools, and Agent SDK wrapper.

## Features

- **Batch API**: `/v1/message_batches` with 50% cost discount
- **Direct HTTP Tools**: Advisor Tool, Tool Search, Programmatic Tools
- **Agent SDK**: Wraps `@anthropic-ai/claude-agent-sdk` with direct HTTP fallback

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/anthropic
```

Install from GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/anthropic
```

Link a local checkout:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/anthropic
```

Load the extension source for one invocation:

```sh
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

## License

MIT
