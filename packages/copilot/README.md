# @omp-provider-capabilities/copilot

GitHub Copilot harness adapter using the official `@microsoft/copilot-sdk`.

## Features

- **HarnessDriver implementation** — Full `HarnessDriver` using `@microsoft/copilot-sdk` for native session management, tool calling, and streaming
- **Event normalization** — All Copilot events normalized to `HarnessEvent` types
- **Cancellation** — AbortController-based cancellation support
- **Optional peer dependency** — SDK is optional; adapter throws clear error if not installed

## Installation

```sh
# Install the Copilot harness adapter
omp plugin install @omp-provider-capabilities/copilot

# Install the Microsoft Copilot SDK (required for the adapter to work)
cd ~/.omp/plugins
npm install @microsoft/copilot-sdk
```

## Usage

The adapter registers itself as an OMPv1 extension. When installed, it provides GitHub Copilot as a harness option through OMP's native tool aggregation.

```typescript
import { createCopilotAdapter } from "@omp-provider-capabilities/copilot";

const adapter = createCopilotAdapter({ permissions: "decline" });

// Start a session
const session = await adapter.start({
  task: "Implement a binary search tree",
  workspacePath: "/path/to/project",
});

// Stream events
for await (const event of adapter.events(session)) {
  console.log(event.type, event);
}

// Cancel if needed
await adapter.cancel(session);

// Cleanup
await adapter.dispose();
```

## Capabilities

| Capability | Supported |
|---|---|
| Structured events | ✅ |
| Cancellation | ✅ |
| Permission handling | ✅ |
| Usage reporting | ✅ |
| Concurrent sessions | ✅ |
| Persistent sessions | ❌ |
| Session resumption | ❌ |
| Model selection | ✅ |

## Results

`copilot_status` returns the agent's answer in `output` when the session has ended, or what went wrong in `error`. After a failure, `output` can be incomplete. A program can also read every event with the adapter's `events()`: it starts from the first event and ends with the turn, however late you call it.

`usage` counts the tokens and requests of every model call so far, sub-agents included, as Copilot reports them: `inputTokens` includes cached tokens. It has no cost: Copilot does not report one in dollars.

## Settings

With `copilot.enabled` set to `false`, the package registers no tools. To turn it off, use `omp plugin config set @omp-provider-capabilities/copilot copilot.enabled false` or the plugin settings screen, and restart OMP. If you installed with `scripts/install.sh`, set `ompProviderCapabilities: {copilot: {enabled: false}}` in `~/.omp/agent/config.yml` instead.

## Permissions

The tools decline Copilot's permission requests, because nobody can answer them, and `copilot_status` lists them in `declinedPermissions`. To approve every request without being asked, use `omp plugin config set @omp-provider-capabilities/copilot copilot.permissions approve` and restart OMP. It applies to all your projects, so only do this if that is acceptable everywhere. A project's files and environment variables cannot change this setting. In a project whose `.env` files set a variable that decides where OMP's files are, such as `HOME` or `XDG_DATA_HOME`, requests are always declined. The same applies on Linux after `/fork` or `/restart` if you keep OMP's files outside `~/.omp`, and everywhere if `PI_CODING_AGENT_DIR` holds a relative path, or `XDG_DATA_HOME` one that leads to a folder with OMP files. If you installed with `scripts/install.sh`, set `ompProviderCapabilities: {copilot: {permissions: approve}}` in `~/.omp/agent/config.yml` instead. Requests that a policy reserves for a person are still declined.

From code, `createCopilotAdapter()` waits for your answer: read `status().pendingApprovals` and call `approve()`, or pass `permissions: "decline"` or `"approve"`.

## Model

Pass `model` to `copilot_spawn`, using Copilot's ids. Without it, Copilot uses its default model.

## License

MIT
