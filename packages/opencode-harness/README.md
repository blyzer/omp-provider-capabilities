# @omp-provider-capabilities/opencode-harness

OpenCode harness adapter for OMPv1 using the official `@opencode/sdk`.

This package controls OpenCode as a coding agent via HTTP client — creating sessions, sending prompts, streaming events, and handling cancellation.

## Features

- **HarnessDriver Implementation**: Full session lifecycle via `@opencode/sdk`
- **Event Normalization**: All events normalized to `HarnessEvent` types
- **Cancellation**: AbortController-based cancellation

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/opencode-harness
```

## OMP Tools

This package registers 3 OMP tools automatically:

| Tool | Description |
|---|---|
| `opencode_spawn` | Start a new OpenCode session |
| `opencode_status` | Check a session; once it has ended, get the agent's answer or error |
| `opencode_cancel` | Cancel a running session |

## Prerequisites

- `@opencode/sdk >= 2.4.0` (optional peer dependency)
- OpenCode CLI installed and authenticated

## Additional Modes

OpenCode also supports server mode (`opencode serve`), Web UI (`opencode web`), and attach to running server. See the [harness README](../harness/README.md) for details.

## Results

`opencode_status` returns the agent's answer in `output` when the session has ended, or what went wrong in `error`. After a failure, `output` can be incomplete. A program can also read every event with the adapter's `events()`: it starts from the first event and ends with the turn, however late you call it.

`usage` adds up the tokens, requests and cost in dollars that OpenCode has reported so far, sub-agents included. `inputTokens` leaves out cached tokens, and `outputTokens` includes reasoning. `requests` counts the steps of the agents, not the calls with which OpenCode names a session or shortens a long conversation; their tokens are included. The cost is OpenCode's own estimate from its price list.

## Settings

With `opencodeHarness.enabled` set to `false`, the package registers no tools. To turn it off, use `omp plugin config set @omp-provider-capabilities/opencode-harness opencodeHarness.enabled false` or the plugin settings screen, and restart OMP. If you installed with `scripts/install.sh`, set `ompProviderCapabilities: {opencode-harness: {enabled: false}}` in `~/.omp/agent/config.yml` instead.

## Permissions

When OpenCode's own settings make the agent ask for permission, the tools decline, because nobody can answer, and `opencode_status` lists the requests in `declinedPermissions`. The agent goes on without them. To allow something, set its permission to `allow` in OpenCode's settings. Questions to the user are dismissed too.

From code, `createOpenCodeAdapter()` waits for your answer: read `status().pendingApprovals` and call `approve()`, or pass `permissions: "decline"` or `"approve"`. An approval is for that one request; declining one also declines the others of the same step.

A session lasts until its sub-agents and the commands it runs in the background have finished too. Once only commands are left, it waits up to 10 minutes for them, because a server never ends; OpenCode then stops them. From code, change that with `shellWaitMs`.

## Model

Pass `model` to `opencode_spawn` as `provider/model`, using OpenCode's ids, for example `anthropic/claude-sonnet-5-6`. Without it, OpenCode uses the model in its own settings.

## License

MIT
