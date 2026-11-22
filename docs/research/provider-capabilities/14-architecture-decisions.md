# Architecture Decisions

## ADR-001: Core + Provider Extensions Architecture

**Status:** Accepted
**Date:** 2025-11-21

### Context
The extension needed to support multiple providers (Anthropic, OpenAI, xAI, etc.) with shared infrastructure (batch state machine, credential resolver, capability registry).

### Decision
Split into core library + provider extensions:
- `@omp-provider-capabilities/core` — Shared infrastructure
- `@omp-provider-capabilities/anthropic` — Anthropic-specific features
- `@omp-provider-capabilities/openai` — OpenAI-specific features
- etc.

### Consequences
- ✅ Composable — users install only what they need
- ✅ Tree-shakeable — no unused provider code
- ✅ Independent versioning — providers can evolve independently
- ❌ More packages to publish and maintain

## ADR-002: HarnessDriver Over Vercel AI SDK

**Status:** Accepted
**Date:** 2025-11-21

### Context
Vercel AI SDK provides a unified harness abstraction for 5 coding-agent runtimes with sandbox support.

### Decision
Implement `HarnessDriver` abstraction instead of adopting Vercel AI SDK as primary abstraction.

### Rationale
- Our HarnessDriver covers 22 harnesses vs Vercel's 5
- Native protocol access — Vercel hides harness-specific protocols
- Durable execution — Vercel is session-based, not durable
- OMPv1 integration — Vercel doesn't integrate with OMPv1

### Consequences
- ✅ Full harness coverage (22 vs 5)
- ✅ Native protocol access
- ✅ Durable execution with session persistence
- ✅ OMPv1 integration (task DAG, async jobs, worktree)
- ❌ Need to implement sandbox layer separately
- ❌ Need AI SDK compatibility wrapper for React UI

## ADR-003: TypeScript Source Published Directly

**Status:** Accepted
**Date:** 2025-11-21

### Context
OMPv1 loads extensions as raw `.ts` files via Bun runtime — no compilation step.

### Decision
Publish TypeScript source directly without compilation. `main`/`types` in `package.json` point to `src/`.

### Consequences
- ✅ No build step needed — OMP loads `.ts` directly
- ✅ Faster development — no compilation
- ❌ Requires Bun runtime — not compatible with Node.js directly
- ❌ TypeScript errors only caught at runtime

## ADR-004: Optional Peer Dependencies for Agent SDKs

**Status:** Accepted
**Date:** 2025-11-21

### Context
Agent SDK wrappers (Anthropic, OpenAI, Mistral, xAI) depend on provider SDK packages.

### Decision
Use optional peer dependencies — SDK wrappers gracefully degrade to direct HTTP if SDK package isn't installed.

### Consequences
- ✅ Users install only what they need
- ✅ No hard dependency on SDK packages
- ✅ Graceful fallback to direct HTTP
- ❌ More complex error handling

## ADR-005: Event Normalization for Harness Adapters

**Status:** Accepted
**Date:** 2025-11-21

### Context
Each harness produces different event formats (JSONL, NDJSON, SSE, JSON-RPC).

### Decision
Normalize all harness events to 16 canonical event types:
- `session_created`, `session_resumed`, `turn_started`, `message`
- `tool_requested`, `tool_completed`, `permission_requested`, `permission_resolved`
- `file_modified`, `process_started`, `process_completed`, `usage`
- `retry`, `turn_completed`, `turn_failed`, `session_cancelled`

### Consequences
- ✅ Unified event handling across all harnesses
- ✅ Original provider data preserved for debugging
- ❌ Some provider-specific data may be lost in normalization
- ❌ Need to maintain event mapping for each adapter

## ADR-006: Capability-Based Harness Selection

**Status:** Accepted
**Date:** 2025-11-21

### Context
Multiple harnesses may be available for a task. Selection needs to be deterministic.

### Decision
Use capability-based selection with deterministic rules:
1. Required protocol (ACP, CLI, HTTP, JSONL)
2. Required capabilities (streaming, cancellation, permissions)
3. User preferences
4. Available credentials
5. OS compatibility

### Consequences
- ✅ Deterministic selection — same input always produces same result
- ✅ No LLM-based selection — avoids hallucination
- ✅ Transparent — users can understand why a harness was selected
- ❌ May not select the "best" harness for all cases

## ADR-007: Sandbox Layer with Multiple Providers

**Status:** Accepted
**Date:** 2025-11-21

### Context
Harness execution needs isolation for security and parallel execution.

### Decision
Implement sandbox layer with 4 providers:
- `JustBashSandbox` — In-process isolation for local dev
- `OvnfsSandbox` — OMPv1 CoW filesystem isolation
- `VercelSandbox` — VM isolation via `@ai-sdk/sandbox-vercel`
- `E2BSandbox` — MicroVM isolation via `@e2b/sdk` (E2B or VibeMon)

### Consequences
- ✅ Multiple isolation levels for different use cases
- ✅ OMPv1 native isolation (OVNFS) integrated
- ✅ Cross-platform VM isolation (VibeMon/E2B)
- ❌ Vercel and E2B sandboxes require optional peer dependencies

## ADR-008: A2A Protocol for Cross-Provider Delegation

**Status:** Accepted
**Date:** 2025-11-21

### Context
Agents from different providers need to communicate and delegate tasks.

### Decision
Implement A2A (Agent-to-Agent) protocol based on Linux Foundation Agent-to-Agent v1.0 spec.

### Consequences
- ✅ Cross-provider agent delegation
- ✅ Standard protocol — not proprietary
- ✅ Compatible with OMP2
- ❌ Additional protocol to maintain

## ADR-009: No Local Inference Support

**Status:** Accepted
**Date:** 2025-11-21

### Context
Local inference (Ollama, llama.cpp, etc.) was considered for the extension.

### Decision
Explicitly exclude local inference from the extension scope.

### Rationale
- OMPv1 already has Ollama support (`ollama.ts`)
- Local inference is outside the extension's scope
- Cloud inference is the primary use case

### Consequences
- ✅ Clear scope boundary
- ✅ No duplication of OMPv1's Ollama support
- ❌ Users need OMPv1 for local inference

## ADR-010: No SDK Adoption for Mastra, Strands, Semantic Kernel

**Status:** Accepted
**Date:** 2025-11-21

### Context
Multiple agent SDKs (Mastra, Strands, Semantic Kernel, Portkey) were evaluated.

### Decision
Reject all — they duplicate OMPv1's native capabilities (task DAG, async jobs, hooks, routing).

### Consequences
- ✅ No unnecessary dependencies
- ✅ OMPv1 native capabilities used instead
- ✅ Simpler architecture
- ❌ May miss future SDK features
