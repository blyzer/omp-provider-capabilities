# Repository Baseline — omp-provider-capabilities

## Overview

`omp-provider-capabilities` is an OMPv1 extension ecosystem published as 12 npm packages under the `@omp-provider-capabilities` scope. The extension provides capabilities that OMPv1 does not natively offer: batch APIs, server-side tools, harness orchestration, sandbox isolation, AI SDK compatibility, and inter-agent protocols.

## Repository Structure

```
omp-provider-capabilities/
├── packages/
│   ├── core/          — Shared infrastructure (batch, credentials, A2A/ACP/MCP, Agent SDK)
│   ├── keychain/      — macOS Keychain credential adapter (Swift)
│   ├── anthropic/     — Anthropic batch + direct HTTP tools + Agent SDK
│   ├── openai/        — OpenAI batch + server-side tools + Agent SDK
│   ├── xai/           — xAI batch + agentic tools + Agent SDK
│   ├── openrouter/    — OpenRouter batch + server tools
│   ├── qwen/          — Qwen batch (OpenAI-compatible)
│   ├── together/      — Together AI batch (OpenAI-compatible)
│   ├── mistral/       — Mistral batch + Agents API + Agent SDK
│   ├── cloudflare/    — Cloudflare async batch
│   ├── harness/       — Multi-harness orchestration (22 adapters, sandbox, AI SDK)
│   └── junie/         — JetBrains Junie provider (BYOK, Mellum, MCP)
├── tests/             — Shared test utilities
├── scripts/
│   ├── publish.sh     — npm publish all packages
│   └── install.sh     — Symlink to ~/.omp/agent/extensions/
├── docs/
│   └── research/      — Research artifacts
├── .github/workflows/
│   ├── ci.yml         — TypeScript + tests on PR
│   └── publish.yml    — Auto-publish on merge to main
└── .omp-plugin/
    └── marketplace.json — OMP Marketplace catalog
```

## Package Versions

All 12 packages are published at version `0.1.2` on npm.

| Package | Version | Dependencies |
|---|---|---|
| `@omp-provider-capabilities/core` | 0.1.2 | None |
| `@omp-provider-capabilities/keychain` | 0.1.2 | core |
| `@omp-provider-capabilities/anthropic` | 0.1.2 | core |
| `@omp-provider-capabilities/openai` | 0.1.2 | core |
| `@omp-provider-capabilities/xai` | 0.1.2 | core |
| `@omp-provider-capabilities/openrouter` | 0.1.2 | core |
| `@omp-provider-capabilities/qwen` | 0.1.2 | core |
| `@omp-provider-capabilities/together` | 0.1.2 | core |
| `@omp-provider-capabilities/mistral` | 0.1.2 | core |
| `@omp-provider-capabilities/cloudflare` | 0.1.2 | core |
| `@omp-provider-capabilities/harness` | 0.1.2 | core |
| `@omp-provider-capabilities/junie` | 0.1.2 | core |

## Distribution Methods

1. **omppackages.com** — Auto-discovered via npm keywords (`omp-package`, `omp-plugin`, `omp-extension`, `oh-my-pi`)
2. **npm** — `npm install @omp-provider-capabilities/harness`
3. **OMP Marketplace** — `omp plugin marketplace add blyzer/omp-provider-capabilities`
4. **Direct symlink** — `bash scripts/install.sh user`

## CI/CD

- **TypeScript check**: `tsc --noEmit` across all packages
- **Tests**: 184 pass, 0 fail, 344 expect() calls
- **Auto-publish**: On merge to `main`, publishes all packages to npm
- **NPM_TOKEN**: Required secret in GitHub repo settings

## Key Design Decisions

1. **Core + provider extensions** — Shared infrastructure in `core`, thin provider-specific extensions
2. **Optional peer dependencies** — Agent SDK wrappers gracefully degrade without SDK packages
3. **TypeScript source published** — OMPv1 loads `.ts` directly via Bun; no compilation step
4. **HarnessDriver abstraction** — Unified interface for 22 different coding-agent runtimes
5. **Sandbox layer** — 4 providers (JustBash, OVNFS, Vercel, E2B/VibeMon) for execution isolation
6. **AI SDK compatibility** — `AISDKHarnessAgent` wrapper for React `useChat` integration

## Test Coverage

| Component | Tests | Expect calls |
|---|---|---|
| Core (batch, credentials, eligibility) | 21 | 37 |
| Harness (registry, session, orchestrator) | 35 | 62 |
| Harness adapters (22 adapters) | 114 | 197 |
| Sandbox + AI SDK | 20 | 34 |
| Junie provider | 17 | 28 |
| **Total** | **184** | **344** |
