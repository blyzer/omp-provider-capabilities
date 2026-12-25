# @omp-provider-capabilities/anthropic

Anthropic **batch** and **maker server-tool** surfaces for OMPv1 (direct HTTP until RFC B). Does not replace OMPv1 Watchdog Advisor, catalog streaming, or chat prompt-cache markers.

## Features

| Tool / surface | Kind | Notes |
|---|---|---|
| `anthropic_batch_submit` | Async server lifecycle | Message Batches API |
| `anthropic_batch_job` | Async server lifecycle | List batch jobs, check one, read results or cancel |
| `anthropic_advisor_call` | Maker server tool | `advisor_20260301` — **not** Watchdog Advisor |
| `anthropic_tool_search_call` | Maker server tool | Tool Search (no beta header). Pass your `tools`; they are sent deferred |
| `anthropic_programmatic_call` | Maker server tool | Programmatic Tool Calling (no beta header). Pass your `tools`; Claude calls them from code execution |
| Agent loop (`AnthropicAgentSDK`) | Library export | Messages API for your own tools and history; optional `@anthropic-ai/claude-agent-sdk` otherwise |

Calls return the raw response. Your tools are not executed by the extension.

Defaults: advisor `claude-opus-5-6` (`claude-fable-5-2` for Fable/Mythos 5.1+ executors), agent model
`claude-opus-5-6`, `maxTokens` 16000. Opus 5.6 and Fable need 30-day data retention; under zero data
retention pass `advisorModel: "claude-opus-5-5"`. Optional `effort` maps to `output_config.effort`.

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

## Settings

`batch.enabled` controls the batch tools and `tools.enabled` the others. To turn them off, use for example `omp plugin config set @omp-provider-capabilities/anthropic batch.enabled false` or the plugin settings screen, and restart OMP. If you installed with `scripts/install.sh`, set `ompProviderCapabilities: {anthropic: {batch.enabled: false}}` in `~/.omp/agent/config.yml` instead.

## License

MIT
