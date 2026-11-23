# @omp-provider-capabilities/harness

Multi-harness orchestration for coding-agent runtimes. Control 21 different AI coding agents through a unified interface with sandboxed execution and AI SDK compatibility.

## Features

- **21 Harness Adapters**: Claude Code, Codex, OMP/Pi, DSH, Devin, Qwen Code, Kiro, Kilo Code, Kimi Code, Mistral Vibe, Hermes Agent, Xiaomi MiMo Code, Command Code, OpenCode, Cline, Cursor, Deep Agents, fx, GitHub Copilot, Grok Build, Meta Muse Code, JetBrains Junie
- **Sandboxed Execution**: 4 sandbox providers — JustBash (in-process), OVNFS (copy-on-write filesystem), Vercel Sandbox, E2B/VibeMon (microVMs)
- **AI SDK Compatibility**: `AISDKHarnessAgent` wrapper for `useChat` React hooks and UI rendering
- **Session Management**: Durable sessions with event normalization, usage tracking, and recovery
- **Capability-Based Selection**: Deterministic harness selection based on protocol, capabilities, and preferences

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/harness
```

Install from GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/harness
```

Link a local checkout:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/harness
```

Load the extension source for one invocation:

```sh
omp -e /path/to/omp-provider-capabilities/packages/harness/src/index.ts
```

## License

MIT
