# @omp-provider-capabilities/anthropic

Anthropic **batch** and **maker server-tool** surfaces for OMPv1 (direct HTTP until RFC B). Does not replace OMPv1 Watchdog Advisor, catalog streaming, or chat prompt-cache markers.

## Features

| Tool / surface | Kind | Notes |
|---|---|---|
| `anthropic_batch_submit` | Async server lifecycle | Message Batches API |
| `anthropic_advisor_call` | Maker server tool | `advisor_20260301` — **not** Watchdog Advisor |
| `anthropic_tool_search_call` | Maker server tool | Tool Search beta |
| `anthropic_programmatic_call` | Maker server tool | Programmatic Tool Calling beta |
| Agent SDK module | Library export | optional `@anthropic-ai/claude-agent-sdk` |

## Not in this package

| Surface | Owner |
|---|---|
| OMPv1 Watchdog Advisor | `packages/coding-agent/src/advisor/` |
| Chat prompt caching | OMPv1 `PromptCacheCaps` / ContextSpec |
| Claude Code sessions | `@omp-provider-capabilities/claude-code` |

## Installation

```sh
omp plugin install @omp-provider-capabilities/anthropic
```

## License

MIT
