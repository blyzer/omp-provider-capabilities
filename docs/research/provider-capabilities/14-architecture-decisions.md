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

---

# Proposed decisions

ADR-011 to ADR-018 come from the verification research of 2026-12-27 ([20](20-verification-audit.md) to [23](23-verification-implementation-plan.md)). They are **not accepted** as decisions. The code already follows ADR-011, ADR-013, ADR-015, ADR-016 and ADR-018, ADR-014 for the six flags that WP3 names, and ADR-012 except that the three registries are deprecated and not yet removed. Finding numbers (F1–F10) are defined in document 20.

## ADR-011: Contract Tables First, Properties Second

**Status:** Proposed
**Date:** 2026-12-27

### Context
There are 688 tests, but the batch limits that the code enforces can be removed without failing any of them. A decision table written for two files raised the mutants caught from 65% to 100% and from 76% to 95%. Properties caught fewer there, but a separate suite gave minimal examples of four defects in text, metadata and stored files.

### Decision
- Test each capability rule with an explicit table that includes both sides of every boundary.
- Use `fast-check`, as a development dependency only, for rules that must hold for all input.
- Turn each counterexample into a row of a table.
- Run mutation testing on demand. Its score is never a merge gate.

### Alternatives
Property tests as the main method (most rules here are small mappings that a table covers fully); a coverage target (does not show wrong classifications); no change.

### Consequences
- ✅ Wrong classifications fail a test
- ✅ No production dependency or runtime cost; under 5 s more in CI
- ✅ Security: rules about untrusted text are stated once and tried with many inputs
- ❌ Tables must be updated when a provider changes

### Reconsider when
The suite takes over a minute, or the properties find nothing in a year.

## ADR-012: Keep Provider Facts Once, Beside the Code That Enforces Them

**Status:** Proposed
**Date:** 2026-12-27

### Context
`CapabilityRegistry`, `BatchEligibility` and `BetaFeatureRegistry` are not used at runtime. They repeat facts from the batch clients, lack several limits, accept any model whose name contains `gpt` or `claude`, and return `false` for unknown providers. Chat features in them belong to OMP's catalog (see [19](19-native-first-cutover.md)).

### Decision
- Each batch client owns its limits, with source, date checked and origin.
- Remove the three registries after one release that marks them deprecated.
- Do not copy chat capabilities or model lists from the host catalog.
- If a capability table is ever needed again, it must separate *supported*, *unsupported* and *unknown*.

### Alternatives
Wire the registry in (would reject valid batches over 1,000 requests for four providers, and add a second catalog); generate it from OMP's catalog (no reader); keep it (a false source of truth).

### Consequences
- ✅ One place to correct a fact
- ✅ Smaller `core`; slightly less work at start-up
- ✅ Security: no predicate that looks like a check but is not one
- ❌ Breaks outside users of these exports
- ❌ The removal needs a new version range and release of 19 packages

### Reconsider when
OMP2 accepts ADR 0084 placement 5 with batch axes, or an outside user of the registry appears.

## ADR-013: User Text Must Not Become Prompt Structure

**Status:** Proposed
**Date:** 2026-12-27

### Context
Llama 3.3 batches on Cloudflare need a hand-built prompt. The current cleaning runs once, so nested markers survive and a message can add a `system` turn (F1).

### Decision
Any code that builds a prompt as text removes control markers until none is left, in time proportional to the text, and has a property test that counts the resulting turns. Prefer structured messages wherever the provider accepts them.

### Alternatives
Repeat the replacement until nothing changes (8.6 s on 400 KB of nested markers); reject messages that contain markers (blocks legitimate text about Llama); escape them (the format documents no escape); stop supporting the model.

### Consequences
- ✅ Security: closes a prompt-injection path
- ✅ No cost for text without `<|`; about 0.1 s per 1 MB otherwise
- ❌ Text that quotes these markers loses them, as today

### Reconsider when
Cloudflare accepts messages for this model in batches.

## ADR-014: A Declared Harness Capability Needs a Demonstration

**Status:** Proposed
**Date:** 2026-12-27

### Context
Codex, Muse Code, OpenCode and Claude Code declare abilities they do not have, such as structured output, live steering, resumption and permission handling (F2). ADR-006 relies on these flags for selection.

### Decision
A flag may be `true` only when a test shows the behaviour. Without one it is `false`. `permissionHandling` means that `approve()` has an effect, and `resumption` that a second adapter instance can continue the session.

### Alternatives
Derive flags from the methods present (cannot cover structured output); remove the flags (ADR-006 needs them).

### Consequences
- ✅ `requireCapability` can be trusted
- ✅ Security: no caller believes it controls permissions when it does not
- ✅ No runtime cost
- ❌ Some flags change to `false` for library users

### Reconsider when
OMP selects harnesses with its own capability model.

## ADR-015: Drop Model Entries With Impossible Metadata

**Status:** Proposed
**Date:** 2026-12-27

### Context
The anonymous providers turn public lists into models. Impossible limits and models without text input are accepted (F4). The existing rule is that missing limits are not invented.

### Decision
Drop an entry whose limits are not positive whole numbers, whose output exceeds its context, that takes no text, or that has no id. Never repair or guess a value. A failed listing stays an error, and OMP decides what to show.

### Alternatives
Clamp the values (invents a fact); warn and accept (the failure comes later, during a chat).

### Consequences
- ✅ Extends the existing rule, and adds no fallback policy
- ✅ Security: outside data cannot claim abilities that a model lacks
- ✅ No measurable runtime cost
- ❌ A model with one wrong field disappears until its provider corrects it

### Reconsider when
A useful model is dropped because of a known error in its list.

## ADR-016: Record Where a Provider Fact Came From, and Check It Weekly

**Status:** Proposed
**Date:** 2026-12-27

### Context
Most past defects were wrong or outdated provider facts. Two could be seen only in live replies (#56, #57). Most batch providers publish something that can be compared without a key. In a prototype, specifications were easy to read and a web page was misread.

### Decision
- Mark each fact and fixture *documented* or *observed*, with source and date. User overrides are never stored as facts.
- Run a weekly job without credentials that compares public specifications and the newest OMP catalog, and reports differences. Web pages are added one at a time.
- Live checks need the owner's approval, a limit and a stored secret. They never run on pull requests.

### Alternatives
Live tests in CI (cost and keys); checks only at release (finds changes late); freshness limits at runtime (would disable working features).

### Consequences
- ✅ Provider changes are noticed before users report them
- ✅ No effect at runtime; security: no secret in the job
- ❌ False alarms when a page changes its layout
- ❌ Undocumented behaviour still needs a live check

### Reconsider when
More than half of the reports in three months are false alarms.

## ADR-017: No Solver, Proof System or Verification-Skill Metadata

**Status:** Proposed
**Date:** 2026-12-27

### Context
The rules here are list membership, comparisons, an 11-state table and a precedence order. All finite ones were checked completely by enumeration: 121 state pairs and 4,096 setting combinations, the latter in 0.2 s. Z3 added 40 MB to answer a question that one line of code shows. OMP2 does not read anything from this repository.

### Decision
- Do not add solvers, proof systems, model checkers, fuzzers or concurrency checkers.
- Check finite rules by enumeration in ordinary tests.
- Do not publish metadata about verification tools or skills. OMP2 owns verification, tool availability, skills and authorization.

### Alternatives
A pilot of gdp-wired or LemmaScript (both young, and they would prove rules that enumeration already covers); a Quint model of the batch store (a second description to maintain).

### Consequences
- ✅ No heavy dependencies and no proofs to maintain
- ✅ A clear boundary with OMP2
- ✅ Security: fewer third-party tools in CI. The prompt rule in ADR-013 is sampled, not proved
- ✅ No effect on runtime performance
- ❌ No proof for unbounded behaviour; property tests only sample it

### Reconsider when
A rule becomes too large to enumerate, this repository starts to enforce a spending or permission budget, or OMP2 builds its job ledger or another contract that needs data from here.

## ADR-018: Report an Unclear Batch Submission as Unclear

**Status:** Proposed
**Date:** 2026-12-27

### Context
When the reply to creating a batch is lost, the job is stored as `failed` without a batch id (F9). The provider may have created the batch and may bill it. A harness reproduced this for a timeout, a 502 and a cut-off reply.

### Decision
- A clear refusal (4xx), or any failure before the creation request, is `failed`.
- Anything unclear after that request keeps the job in `submitting`, with a warning to check the provider's dashboard before sending again.
- Never resend automatically.

### Alternatives
Retry (may create and bill a second batch); search the provider's list for a match (not every provider offers it, and matching is a guess); add a new state (changes the saved format, while `submitting` already covers an interrupted session).

### Consequences
- ✅ Users are warned before paying twice
- ✅ No runtime cost; no change to saved files
- ✅ Security: no new data is stored or sent
- ❌ Such a job stays open until the user checks it

### Reconsider when
Providers accept an idempotency key when a batch is created.
