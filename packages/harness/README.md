# @omp-provider-capabilities/harness

Multi-harness orchestration for coding-agent runtimes. Control 21 different AI coding agents through a unified interface with sandboxed execution and AI SDK compatibility.

## Features

- **21 Harness Adapters**: Claude Code, Codex, OMP/Pi, DSH, Devin, Qwen Code, Kiro, Kilo Code, Kimi Code, Mistral Vibe, Hermes Agent, Xiaomi MiMo Code, Command Code, OpenCode, Cline, Cursor, Deep Agents, fx, GitHub Copilot, Grok Build, Meta Muse Code, JetBrains Junie
- **Sandboxed Execution**: 4 sandbox providers — JustBash (in-process), OVNFS (copy-on-write filesystem), Vercel Sandbox, E2B/VibeMon (microVMs)
- **AI SDK Compatibility**: `AISDKHarnessAgent` wrapper for `useChat` React hooks and UI rendering
- **Session Management**: Durable sessions with event normalization, usage tracking, and recovery
- **Capability-Based Selection**: Deterministic harness selection based on protocol, capabilities, and preferences

## Installation

```bash
npm install @omp-provider-capabilities/harness @omp-provider-capabilities/core
```

## Usage

```typescript
import { HarnessRegistry, Orchestrator } from "@omp-provider-capabilities/harness";

// Select harness by capabilities
const registry = new HarnessRegistry();
const harness = registry.select({ protocol: "acp", capabilities: ["streaming", "cancellation"] });

// Orchestrate multiple harnesses
const orchestrator = new Orchestrator({
  useSandbox: true,
  sandboxConfig: { provider: "just-bash" }
});

const session = await orchestrator.spawn("claude-code", {
  task: "Refactor the authentication module",
  model: "claude-sonnet-4-20250514"
});

// Stream events
for await (const event of session.events()) {
  console.log(event.type, event.data);
}
```

## Supported Protocols

| Protocol | Harnesses |
|---|---|
| **Structured CLI** | Claude Code, DSH, Qwen Code, Mistral Vibe, Cline, Cursor, Deep Agents, fx, GitHub Copilot, Grok Build, Muse Code, Xiaomi MiMo Code, Command Code |
| **ACP (JSON-RPC)** | Devin, Kiro, Kilo Code, Kimi Code, fx, Grok Build, JetBrains Junie |
| **HTTP/SSE** | Codex App Server, OpenCode, Hermes Agent |
| **JSONL stdio** | OMP/Pi RPC |

## Sandbox Providers

- **JustBash**: In-process isolation with path restrictions and command allowlist
- **OVNFS**: Native OMP1 copy-on-write filesystem isolation
- **Vercel Sandbox**: Production VM isolation via `@ai-sdk/sandbox-vercel`
- **E2B/VibeMon**: Hardware-virtualized microVMs via `@e2b/sdk`
