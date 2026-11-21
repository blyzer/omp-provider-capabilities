# Modular Extension Architecture Design

> **Status: ✅ Implemented** (PR #6 merged, PR #7 cleanup merged)
>
> This document describes the architecture that was implemented. The actual package structure may have evolved beyond this design — see the repo's `packages/` directory for the current state.

## Overview

This document defines the package structure for splitting the monolithic `omp-provider-capabilities` extension into a core library + provider-specific extensions, following **Option B: Core Library + Provider Extensions**.

## Additional Packages Added After Initial Design

Beyond the original design, the following packages and features were added:

- **`packages/harness/`** — Multi-harness orchestration with unified HarnessDriver contract, **20 harness adapters**, registry, session manager, orchestrator, sandbox layer, AI SDK compatibility
- **Agent SDK wrappers** — `agent-sdk.ts` in `core`, `anthropic`, `openai`, `mistral`, `xai` packages
- **A2A/ACP/MCP protocols** — `a2a.ts`, `acp.ts`, `mcp.ts` in `core` package for cross-agent communication

### Harness Package Structure

```
packages/harness/
├── src/
│   ├── index.ts                    # Public API exports
│   ├── types.ts                    # Normalized event types (16 types)
│   ├── driver.ts                   # HarnessDriver interface
│   ├── registry.ts                 # Capability-based harness selection
│   ├── session.ts                  # Session state management
│   ├── orchestrator.ts             # Multi-harness coordination
│   ├── extension.ts                # OMP ExtensionAPI integration
│   │
│   ├── adapter/                    # 20 harness-specific adapters
│   │   ├── omp-rpc.ts              # OMP/Pi JSONL stdio RPC
│   │   ├── claude-code.ts          # Claude Code structured CLI
│   │   ├── codex-app-server.ts     # Codex JSON-RPC HTTP + SSE
│   │   ├── opencode.ts             # OpenCode HTTP/SSE REST API
│   │   ├── dsh.ts                  # DeepSeek headless CLI NDJSON
│   │   ├── devin.ts                # Devin ACP + REST fallback
│   │   ├── qwen-code.ts            # Qwen Code structured CLI
│   │   ├── kiro.ts                 # Kiro ACP stdio
│   │   ├── kilo-code.ts            # Kilo Code ACP stdio
│   │   ├── kimi-code.ts            # Kimi CLI + ACP dual-mode
│   │   ├── mistral-vibe.ts         # Mistral Vibe structured CLI
│   │   ├── hermes-agent.ts         # Hermes REST API + SSE
│   │   ├── mimo-code.ts            # Xiaomi MiMo structured CLI
│   │   ├── command-code.ts         # Command Code structured CLI
│   │   ├── cline.ts                # Cline structured CLI
│   │   ├── cursor.ts               # Cursor headless CLI
│   │   ├── deepagents.ts           # Deep Agents Python CLI
│   │   ├── fx.ts                   # fx CLI + ACP dual-mode
│   │   ├── github-copilot.ts       # GitHub Copilot headless CLI
│   │   └── grok-build.ts           # Grok Build CLI + ACP dual-mode
│   │
│   ├── sandbox/                    # 4 sandbox providers
│   │   ├── just-bash.ts            # Path restriction sandbox (default)
│   │   ├── ovnfs.ts                # OMP1 CoW filesystem isolation
│   │   ├── vercel.ts               # Vercel VM sandbox (optional)
│   │   └── e2b.ts                  # E2B/VibeMon microVM (optional)
│   │
│   ├── sandbox.ts                  # SandboxSession interface + factory
│   ├── ai-sdk.ts                   # AI SDK compatibility wrapper
│   └── ai-sdk-types.ts             # AI SDK-compatible type definitions
│
├── tests/
│   └── harness.test.ts             # 114 tests for all adapters
├── package.json
└── tsconfig.json
```

### Sandbox Layer

The sandbox layer provides isolated execution environments for harness processes:

- **JustBashSandbox** — In-process sandbox with workspace path restrictions, command allowlist, env sanitization. No VM overhead.
- **OvnfsSandbox** — OMP1's native copy-on-write filesystem isolation. Auto-detects `ovnfs` binary, creates isolated CoW checkouts with `getDiff()` for change tracking.
- **VercelSandbox** — Wraps `@ai-sdk/sandbox-vercel` for production VM isolation (optional peer dependency).
- **E2BSandbox** — Wraps `@e2b/sdk` for microVM isolation. Compatible with both E2B cloud and self-hosted VibeMon (`stencil-hq/vibemon`).

Two-layer isolation: OVNFS (filesystem) + VibeMon/E2B (execution) = full Vercel AI SDK harness equivalent.

### AI SDK Compatibility

The `AISDKHarnessAgent` wrapper converts `HarnessEvent` streams to AI SDK `TextStreamPart` format for `useChat` React hook integration. Provides `stream()` and `generate()` methods compatible with AI SDK surfaces.

## Current State (Monolithic, Historical)

The extension currently has 16 TypeScript files in a single package:

```
src/
├── index.ts                          (430 lines — registers everything)
├── batch/
│   ├── state-machine.ts              (78 lines — types, enums, transitions)
│   ├── persistence.ts                (115 lines — JSON file store)
│   ├── eligibility.ts                (110 lines — deterministic evaluator)
│   ├── anthropic.ts                  (221 lines — Anthropic batch HTTP client)
│   └── openai.ts                     (270 lines — OpenAI batch HTTP client)
├── credentials/
│   ├── resolver.ts                   (multi-source credential resolver)
│   └── keychain-swift.ts            (Swift Keychain adapter)
├── features/
│   ├── beta-features.ts             (Anthropic beta features registry)
│   ├── direct-http.ts               (Anthropic direct HTTP client)
│   └── direct-http-multi.ts         (OpenAI, Gemini, Groq, xAI direct HTTP)
├── providers/
│   └── capabilities.ts              (398 lines — 14 providers registry)
├── commands/
│   ├── batch-tools.ts               (292 lines — 5 batch tools)
│   ├── provider-tools.ts            (provider info tool)
│   └── commands.ts                  (slash commands)
└── types/
    └── oh-my-pi.d.ts               (standalone OMP type declarations)
```

## Target Architecture

### Package Structure

```
omp-provider-capabilities/
├── packages/
│   ├── core/                         # @omp-provider-capabilities/core
│   │   ├── src/
│   │   │   ├── index.ts              # Public API exports
│   │   │   ├── batch/
│   │   │   │   ├── state-machine.ts  # BatchJobStatus, BatchRequest, BatchJob, transitions
│   │   │   │   ├── persistence.ts    # BatchStore (JSON file persistence)
│   │   │   │   ├── eligibility.ts    # BatchEligibility evaluator
│   │   │   │   └── openai-compatible.ts # Generic OpenAI-compatible batch client
│   │   │   ├── credentials/
│   │   │   │   ├── resolver.ts       # CredentialResolver (env, OMP stored)
│   │   │   │   └── types.ts          # ResolvedCredential interface
│   │   │   ├── providers/
│   │   │   │   ├── capabilities.ts   # CapabilityRegistry, ProviderCapability types
│   │   │   │   └── registry.ts       # Provider registration helpers
│   │   │   ├── features/
│   │   │   │   └── beta-features.ts  # BetaFeatureRegistry
│   │   │   └── types/
│   │   │       └── oh-my-pi.d.ts    # OMP type declarations
│   │   ├── tests/
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── keychain/                     # @omp-provider-capabilities/keychain
│   │   ├── src/
│   │   │   ├── index.ts              # KeychainCredentialAdapter
│   │   │   └── keychain-swift.ts     # Swift Security.framework adapter
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── anthropic/                    # @omp-provider-capabilities/anthropic
│   │   ├── src/
│   │   │   ├── index.ts              # Extension entry point
│   │   │   ├── batch-client.ts       # AnthropicBatchClient
│   │   │   ├── direct-http.ts        # AnthropicDirectHttpClient (Advisor, Tool Search)
│   │   │   ├── capabilities.ts       # Anthropic provider capabilities registration
│   │   │   └── tools.ts              # advisor_call tool registration
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── openai/                       # @omp-provider-capabilities/openai
│   │   ├── src/
│   │   │   ├── index.ts              # Extension entry point
│   │   │   ├── batch-client.ts       # OpenAIBatchClient
│   │   │   ├── direct-http.ts        # OpenAIDirectHttpClient (Code Interpreter, Web Search, File Search)
│   │   │   ├── capabilities.ts       # OpenAI provider capabilities registration
│   │   │   └── tools.ts              # openai_server_side_call tool
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── xai/                          # @omp-provider-capabilities/xai
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── batch-client.ts       # xAIBatchClient (OpenAI-compatible)
│   │   │   ├── direct-http.ts        # xAIDirectHttpClient (agentic tools)
│   │   │   ├── capabilities.ts
│   │   │   └── tools.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── openrouter/                   # @omp-provider-capabilities/openrouter
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── batch-client.ts       # OpenRouterBatchClient
│   │   │   ├── direct-http.ts        # OpenRouterDirectHttpClient (server tools)
│   │   │   ├── capabilities.ts
│   │   │   └── tools.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── qwen/                         # @omp-provider-capabilities/qwen
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── batch-client.ts       # Uses core's OpenAI-compatible adapter
│   │   │   ├── capabilities.ts
│   │   │   └── tools.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── together/                     # @omp-provider-capabilities/together
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── batch-client.ts       # Uses core's OpenAI-compatible adapter
│   │   │   ├── capabilities.ts
│   │   │   └── tools.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── mistral/                      # @omp-provider-capabilities/mistral
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── batch-client.ts       # Uses core's OpenAI-compatible adapter
│   │   │   ├── direct-http.ts        # MistralDirectHttpClient (Agents API)
│   │   │   ├── capabilities.ts
│   │   │   └── tools.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── cloudflare/                   # @omp-provider-capabilities/cloudflare
│       ├── src/
│       │   ├── index.ts
│       │   ├── batch-client.ts       # CloudflareBatchClient (queue-based)
│       │   ├── capabilities.ts
│       │   └── tools.ts
│       ├── package.json
│       └── tsconfig.json
│
├── .github/workflows/
│   ├── ci.yml
│   └── ...
├── package.json                      # Workspace root
├── tsconfig.json                     # Shared TypeScript config
└── README.md
```

## Core Library API Surface

### `@omp-provider-capabilities/core`

The core library exports everything needed by provider extensions. It does NOT contain provider-specific HTTP clients.

#### Batch Infrastructure

```typescript
// state-machine.ts
export enum BatchJobStatus { ... }
export interface BatchRequest { ... }
export interface BatchResult { ... }
export interface BatchJob { ... }
export function canTransition(from: BatchJobStatus, to: BatchJobStatus): boolean;
export const VALID_TRANSITIONS: Record<BatchJobStatus, BatchJobStatus[]>;

// persistence.ts
export class BatchStore {
  constructor(storePath?: string);
  createJob(job: Omit<BatchJob, "id" | "createdAt" | "retryCount">): BatchJob;
  getJob(id: string): BatchJob | undefined;
  listJobs(status?: BatchJobStatus): BatchJob[];
  updateStatus(id: string, newStatus: BatchJobStatus, error?: string): boolean;
  addResults(id: string, results: BatchJob["results"]): boolean;
  deleteJob(id: string): boolean;
  save(): Promise<void>;
  restore(): Promise<void>;
  getStatusCounts(): Record<BatchJobStatus, number>;
}

// eligibility.ts
export interface EligibilityResult { eligible: boolean; reasons: string[]; warnings: string[]; }
export interface EligibilityOptions { maxExpectedCost?: number; deadline?: number; maxRequests?: number; }
export class BatchEligibility {
  constructor(registry: CapabilityRegistry);
  evaluate(provider: ProviderId, requests: BatchRequest[], options?: EligibilityOptions): EligibilityResult;
  isRequestBatchable(request: BatchRequest): boolean;
}

// openai-compatible.ts (NEW — shared adapter for Qwen, Together, Mistral)
export interface OpenAICompatibleBatchConfig {
  baseUrl: string;
  apiKey: string;
  completionWindow?: string;
}
export class OpenAICompatibleBatchClient {
  constructor(config: OpenAICompatibleBatchConfig, store: BatchStore);
  submit(requests: BatchRequest[]): Promise<BatchJob>;
  status(jobId: string): Promise<BatchJobStatus>;
  collect(jobId: string): Promise<BatchResult[]>;
  cancel(jobId: string): Promise<void>;
}
```

#### Credential Resolution

```typescript
// credentials/types.ts
export interface ResolvedCredential {
  provider: string;
  source: string;
  hasKey: boolean;
  isOAuth: boolean;
  eligibleForInteractive: boolean;
  eligibleForBatch: boolean;
  eligibleForDirectHttp: boolean;
  additionalSources?: string[];
  orgName?: string;
  email?: string;
}

// credentials/resolver.ts
export class CredentialResolver {
  constructor(adapters?: CredentialAdapter[]);
  resolveForProvider(provider: string, ctx?: ExtensionContext): Promise<ResolvedCredential | null>;
  isBatchEligible(cred: ResolvedCredential | null): boolean;
  isDirectHttpEligible(cred: ResolvedCredential | null): boolean;
  describeSource(cred: ResolvedCredential): string;
  getBatchErrorMessage(cred: ResolvedCredential | null): string;
  getProviderInfo(provider: string): ProviderCredentialInfo;
  addAdapter(adapter: CredentialAdapter): void;
}

export interface CredentialAdapter {
  name: string;
  resolve(provider: string): Promise<ResolvedCredential | null>;
}
```

#### Provider Capabilities

```typescript
// providers/capabilities.ts
export enum FeatureStatus { STABLE, BETA, DEPRECATED, EXPERIMENTAL }
export enum ProviderId { ... }
export interface FeatureDef { ... }
export interface BatchCapability { ... }
export interface ProviderCapability { ... }
export class CapabilityRegistry {
  registerProvider(capability: ProviderCapability): void;
  getProvider(provider: ProviderId): ProviderCapability | undefined;
  getAllProviders(): ProviderCapability[];
  getFeature(provider: ProviderId, featureName: string): FeatureDef | undefined;
  supportsBatch(provider: ProviderId): boolean;
  getBatchCapability(provider: ProviderId): BatchCapability | undefined;
  isModelEligibleForBatch(provider: ProviderId, model: string): boolean;
  getBatchProviders(): ProviderCapability[];
}

// providers/registry.ts (NEW — helpers for provider extensions)
export function registerProviderCapability(registry: CapabilityRegistry, capability: ProviderCapability): void;
```

#### Beta Features

```typescript
// features/beta-features.ts
export interface BetaFeature { ... }
export class BetaFeatureRegistry {
  get(provider: string, feature: string): BetaFeature | undefined;
  enable(provider: string, feature: string): boolean;
  disable(provider: string, feature: string): boolean;
  getAll(): Map<string, BetaFeature>;
}
```

### Core `package.json`

```json
{
  "name": "@omp-provider-capabilities/core",
  "version": "0.1.0",
  "type": "module",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "dependencies": {},
  "peerDependencies": {
    "@oh-my-pi/pi-coding-agent": "*"
  }
}
```

## Provider Extension Template

Each provider extension follows this pattern:

### Extension Entry Point (`index.ts`)

```typescript
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { BatchStore, CredentialResolver, CapabilityRegistry, BatchEligibility } from "@omp-provider-capabilities/core";
import { registerProviderCapabilities } from "./capabilities.js";
import { ProviderBatchClient } from "./batch-client.js";
import { registerTools } from "./tools.js";

export default function providerExtension(pi: ExtensionAPI) {
  const store = new BatchStore();
  const credentialResolver = new CredentialResolver();
  const registry = new CapabilityRegistry();
  const eligibility = new BatchEligibility(registry);

  // Register this provider's capabilities
  registerProviderCapabilities(registry);

  let client: ProviderBatchClient | null = null;

  pi.on("session_start", async (_event, ctx) => {
    const creds = await credentialResolver.resolveForProvider("provider-name", ctx);
    if (creds && credentialResolver.isBatchEligible(creds)) {
      const apiKey = process.env.PROVIDER_API_KEY || "";
      if (apiKey) {
        client = new ProviderBatchClient(apiKey, store);
      }
    }
    await store.restore();
  });

  // Register provider-specific tools
  registerTools(pi, { registry, store, eligibility, credentialResolver, getClient: () => client });

  pi.on("session_shutdown", async () => {
    await store.save();
  });
}
```

### Provider `package.json`

```json
{
  "name": "@omp-provider-capabilities/anthropic",
  "version": "0.1.0",
  "type": "module",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "dependencies": {
    "@omp-provider-capabilities/core": "^0.1.0"
  },
  "peerDependencies": {
    "@oh-my-pi/pi-coding-agent": "*"
  }
}
```

## Keychain Extension

### `@omp-provider-capabilities/keychain`

Optional peer dependency that adds macOS Keychain support to the credential resolver.

```typescript
// keychain/index.ts
import { CredentialAdapter } from "@omp-provider-capabilities/core";

export class KeychainCredentialAdapter implements CredentialAdapter {
  name = "keychain";
  async resolve(provider: string): Promise<ResolvedCredential | null> {
    // Uses Swift Security.framework via compiled helper
    // Falls back to `security` CLI
  }
}

// Usage in provider extension:
// import { KeychainCredentialAdapter } from "@omp-provider-capabilities/keychain";
// credentialResolver.addAdapter(new KeychainCredentialAdapter());
```

```json
{
  "name": "@omp-provider-capabilities/keychain",
  "version": "0.1.0",
  "dependencies": {
    "@omp-provider-capabilities/core": "^0.1.0"
  },
  "optionalDependencies": {}
}
```

## Dependency Graph

```
@omp-provider-capabilities/core
├── (no internal dependencies)
└── peer: @oh-my-pi/pi-coding-agent

@omp-provider-capabilities/keychain
└── @omp-provider-capabilities/core

@omp-provider-capabilities/anthropic
├── @omp-provider-capabilities/core
└── (optional) @omp-provider-capabilities/keychain

@omp-provider-capabilities/openai
├── @omp-provider-capabilities/core
└── (optional) @omp-provider-capabilities/keychain

@omp-provider-capabilities/xai
├── @omp-provider-capabilities/core
└── (optional) @omp-provider-capabilities/keychain

@omp-provider-capabilities/openrouter
├── @omp-provider-capabilities/core
└── (optional) @omp-provider-capabilities/keychain

@omp-provider-capabilities/qwen
├── @omp-provider-capabilities/core (uses OpenAICompatibleBatchClient)
└── (optional) @omp-provider-capabilities/keychain

@omp-provider-capabilities/together
├── @omp-provider-capabilities/core (uses OpenAICompatibleBatchClient)
└── (optional) @omp-provider-capabilities/keychain

@omp-provider-capabilities/mistral
├── @omp-provider-capabilities/core (uses OpenAICompatibleBatchClient)
└── (optional) @omp-provider-capabilities/keychain

@omp-provider-capabilities/cloudflare
├── @omp-provider-capabilities/core
└── (optional) @omp-provider-capabilities/keychain

@omp-provider-capabilities/harness
├── (no internal dependencies — standalone package)
└── peer: @oh-my-pi/pi-coding-agent
    (optional) @ai-sdk/sandbox-vercel — VercelSandbox
    (optional) @e2b/sdk — E2B/VibeMon sandbox
```

## Shared Type Definitions

The `oh-my-pi.d.ts` file moves to `core/src/types/` and is shared via the core package. All provider extensions inherit these types through `@omp-provider-capabilities/core`.

## Migration Plan

### Phase 1: Core Library
1. Create `packages/core/` with shared modules
2. Move `state-machine.ts`, `persistence.ts`, `eligibility.ts` to core
3. Move `resolver.ts` to core (without Keychain — that goes to keychain package)
4. Move `capabilities.ts` to core (without provider-specific registrations)
5. Move `beta-features.ts` to core
6. Create `openai-compatible.ts` batch client in core
7. Move `oh-my-pi.d.ts` to core
8. Set up workspace `package.json`
9. Run tests

### Phase 2: Keychain Extension
1. Create `packages/keychain/`
2. Move `keychain-swift.ts` to keychain package
3. Update core's `CredentialResolver` to support `CredentialAdapter` interface
4. Test Keychain integration

### Phase 3: Anthropic Extension
1. Create `packages/anthropic/`
2. Move `anthropic.ts` batch client
3. Move `direct-http.ts` (Advisor, Tool Search)
4. Create Anthropic capabilities registration
5. Create extension entry point
6. Register `advisor_call` tool

### Phase 4: OpenAI Extension
1. Create `packages/openai/`
2. Move `openai.ts` batch client
3. Move OpenAI server-side tools from `direct-http-multi.ts`
4. Create OpenAI capabilities registration
5. Create extension entry point

### Phase 5: xAI Extension
1. Create `packages/xai/`
2. Create xAI batch client (uses OpenAICompatibleBatchClient)
3. Move xAI agentic tools from `direct-http-multi.ts`
4. Create xAI capabilities registration

### Phase 6: OpenRouter Extension
1. Create `packages/openrouter/`
2. Create OpenRouter batch client
3. Create OpenRouter server tools direct HTTP client
4. Create OpenRouter capabilities registration

### Phase 7: OpenAI-Compatible Providers
1. Create `packages/qwen/`, `packages/together/`, `packages/mistral/`
2. Each uses core's `OpenAICompatibleBatchClient` with provider-specific config
3. Mistral also gets `direct-http.ts` for Agents API

### Phase 8: Cloudflare Extension
1. Create `packages/cloudflare/`
2. Create queue-based batch client
3. Create Cloudflare capabilities registration

### Phase 9: Cleanup
1. Remove monolithic `src/` structure
2. Update CI workflows
3. Update README
4. Push to GitHub

## Workspace Configuration

Root `package.json`:
```json
{
  "name": "omp-provider-capabilities",
  "private": true,
  "workspaces": ["packages/*"],
  "scripts": {
    "build": "bun run --filter '*' build",
    "test": "bun run --filter '*' test",
    "typecheck": "bun run --filter '*' typecheck"
  }
}
```

Root `tsconfig.json`:
```json
{
  "compilerOptions": {
    "module": "ESNext",
    "target": "ES2022",
    "moduleResolution": "bundler",
    "strict": true,
    "declaration": true,
    "outDir": "dist"
  }
}
```

## Notes

- **OpenAI-compatible batch protocol**: Qwen, Together AI, and Mistral all use OpenAI-compatible `/v1/batches` endpoints. A single `OpenAICompatibleBatchClient` in core serves all three, accepting a configurable `baseUrl`.
- **Commands and tools**: Each provider extension registers its own tools. The core library does NOT register tools — that's the extension's responsibility.
- **Shared batch store**: Each provider extension creates its own `BatchStore` instance. Jobs are identified by provider in the `BatchJob` type.
- **No cross-extension communication**: OMP doesn't support cross-extension messaging. Each extension is independent and self-contained.
