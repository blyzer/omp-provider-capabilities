# @omp-provider-capabilities/muse-code-harness

Meta Muse Code harness adapter for OMPv1 using the official `@muse-code/sdk` (MSP protocol).

This package controls Muse Code as a coding agent via Muse Session Protocol — creating sessions, sending prompts, streaming events, and handling cancellation.

## Features

- **HarnessDriver Implementation**: Full session lifecycle via `@muse-code/sdk` MuseClient
- **Event Normalization**: All events normalized to `HarnessEvent` types
- **Cancellation**: AbortController-based cancellation
- **Sessions in memory**: A session ends with the OMP process that started it and cannot be resumed later

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/muse-code-harness
```

## OMP Tools

This package registers 3 OMP tools automatically:

| Tool | Description |
|---|---|
| `muse_code_spawn` | Start a new Muse Code session |
| `muse_code_status` | Check a session; once it has ended, get the agent's answer or error |
| `muse_code_cancel` | Cancel a running session |

## Prerequisites

- `@muse-code/sdk >= 1.4.15` (optional peer dependency)
- Muse Code CLI installed and authenticated

## Results

`muse_code_status` returns the agent's answer in `output` when the session has ended, or what went wrong in `error`. After a failure, `output` can be incomplete. A program can also read every event with the adapter's `events()`: it starts from the first event and ends with the turn, however late you call it.

## Settings

With `museCodeHarness.enabled` set to `false`, the package registers no tools. To turn it off, use `omp plugin config set @omp-provider-capabilities/muse-code-harness museCodeHarness.enabled false` or the plugin settings screen, and restart OMP. If you installed with `scripts/install.sh`, set `ompProviderCapabilities: {muse-code-harness: {enabled: false}}` in `~/.omp/agent/config.yml` instead.

## Permissions

The tools decline Muse Code's permission requests, because nobody can answer them, and `muse_code_status` lists them in `declinedPermissions`. To approve every request without being asked, use `omp plugin config set @omp-provider-capabilities/muse-code-harness museCodeHarness.permissions approve` and restart OMP. It applies to all your projects, so only do this if that is acceptable everywhere. A project's files and environment variables cannot change this setting. In a project whose `.env` files set a variable that decides where OMP's files are, such as `HOME` or `XDG_DATA_HOME`, requests are always declined. The same applies on Linux after `/fork` or `/restart` if you keep OMP's files outside `~/.omp`, and everywhere if `PI_CODING_AGENT_DIR` holds a relative path, or `XDG_DATA_HOME` one that leads to a folder with OMP files. If you installed with `scripts/install.sh`, set `ompProviderCapabilities: {muse-code-harness: {permissions: approve}}` in `~/.omp/agent/config.yml` instead. Requests that a policy reserves for a person are still declined.

From code, `createMuseCodeAdapter()` waits for your answer: read `status().pendingApprovals` and call `approve()`, or pass `permissions: "decline"` or `"approve"`.

## Model

Pass `model` to `muse_code_spawn`, using Muse Code's ids. Without it, Muse Code uses its default model.

## Questions

Muse Code is told that nobody can answer questions here, so the agent does not stop to ask one.

## License

MIT
