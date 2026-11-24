# @omp-provider-capabilities/anthropic

Anthropic **batch** and **beta direct-HTTP** tools for OMPv1. Does not reimplement OMPv1 Advisor/Watchdog or catalog streaming.

## Features

- **Batch API**: `/v1/message_batches` (cost-discounted async)
- **Tool Search**: direct Messages call with beta headers (`anthropic_tool_search_call`)
- **Programmatic Tool Calling**: supported via the direct-HTTP client config
- **Agent SDK module**: optional `@anthropic-ai/claude-agent-sdk` wrapper (library export)

## Not in this package

- **Advisor / Watchdog** — use OMPv1 native Advisor
- **Claude Code sessions** — install `@omp-provider-capabilities/claude-code`

## Installation

```sh
omp plugin install @omp-provider-capabilities/anthropic
```

## License

MIT
