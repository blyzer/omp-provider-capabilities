# Architecture Friction Review

## Duplicate Abstractions

### 1. Advisor Tool — two different products (corrected)

**Finding (superseded):** An earlier cutover treated Anthropic’s **Advisor Tool** as a duplicate of OMPv1 Watchdog Advisor and removed the extension surface.

**Correction (2026-11-24):** They are not the same capability.

**OMPv1 Native (Watchdog Advisor):**
- `packages/coding-agent/src/advisor/` — session-level review agent
- `WATCHDOG.yml` — multi-model roster with fallback chains

**Extension (Anthropic Advisor Tool):**
- Maker Messages server tool `advisor_20260301` + beta `advisor-tool-2026-03-01`
- Executor consults a stronger advisor **mid-turn on Anthropic’s servers**
- Exposed as `anthropic_advisor_call` via direct HTTP until RFC B

**Resolution:** Keep both. Do not delete maker advisor tools from the extension surface. See `19-native-first-cutover.md` case-by-case matrix.

### 2. JustBashSandbox — OMPv1 Native Isolation

**Finding:** The extension's `JustBashSandbox` (484 lines) reimplements path restrictions that OMPv1 handles natively.

**OMPv1 Native:**
- `crates/natives/src/iso.rs` — `IsoBackendKind` enum with Apfs, Btrfs, ZFS, Overlayfs, Projfs, WindowsBlockClone, Rcopy backends
- `packages/coding-agent/src/task/isolation-runner.ts` — Full isolation lifecycle
- `packages/coding-agent/src/worktree/` — Git worktree isolation

**Extension Duplication:**
- `JustBashSandbox` reimplements path restrictions, command allowlist, env sanitization

**Resolution:** Keep `JustBashSandbox` as a lightweight in-process option for local dev, but prefer OMPv1 native isolation for production. The `OvnfsSandbox` delegates to OMPv1's OVNFS.

### 3. Two-Layer Isolation Claim

**Finding:** Documentation claimed "OVNFS (filesystem) + VibeMon/E2B (execution) = full Vercel AI SDK harness equivalent" — this is incorrect.

**Reality:**
- OMPv1 provides BOTH layers natively: OVNFS for CoW filesystem + native isolation backends (Apfs clone on macOS) for execution isolation
- VibeMon/E2B are optional additions for cross-platform VM isolation where OMPv1 native backends are not available

**Resolution:** Corrected documentation to reflect that OMPv1 provides both layers natively; VibeMon/E2B are optional cross-platform additions.

## Shallow Wrappers

### 1. Agent SDK Wrappers

**Finding:** The 4 Agent SDK wrappers (Anthropic, OpenAI, Mistral, xAI) are thin wrappers (~100 lines each) around provider SDKs.

**Assessment:** These are justified because:
- They provide provider-native agent control that OMPv1 doesn't expose
- They are optional peer dependencies — no hard dependency
- They gracefully degrade to direct HTTP if SDK package isn't installed

**Resolution:** Keep as-is. They are thin by design.

### 2. OpenAI-Compatible Batch Client

**Finding:** Qwen, Together, and Mistral all use OpenAI-compatible batch endpoints. The extension uses a single `OpenAIBatchClient` with configurable base URL.

**Assessment:** This is the correct approach — one adapter serves all three providers.

**Resolution:** No change needed.

## Lifecycle Overlap

### 1. Session Management

**Finding:** The extension's `SessionManager` tracks harness session state, while OMPv1 has native session management.

**Assessment:** These operate at different boundaries:
- OMPv1 manages OMP sessions (user interactions, context)
- Extension manages harness sessions (external agent lifecycles)

**Resolution:** No duplication — different execution contexts.

### 2. Async Jobs

**Finding:** The extension's `Orchestrator` coordinates long-running harnesses, while OMPv1 has `AsyncJobManager`.

**Assessment:** The extension should integrate with OMPv1's `AsyncJobManager` rather than creating parallel durable execution.

**Resolution:** Documented as integration point — the orchestrator should use OMPv1's async job infrastructure for durable execution.

## Dependency Complexity

### 1. Package Dependencies

**Finding:** 12 packages with peer dependency on `core`.

**Assessment:** This is the correct structure — core contains shared infrastructure, provider extensions are thin.

**Resolution:** No change needed.

### 2. Optional Peer Dependencies

**Finding:** Agent SDK wrappers use optional peer dependencies (`@anthropic-ai/claude-agent-sdk`, `@openai/agents`, etc.).

**Assessment:** This is the correct approach — users install only what they need.

**Resolution:** No change needed.

## Simplification Opportunities

### 1. Consolidate Structured CLI Adapters

**Finding:** 7 structured CLI adapters share ~300 lines of subprocess lifecycle code.

**Resolution:** Already done — `StructuredCliAdapter` base class (301 lines) shared by all structured CLI adapters. Saved 2,282 lines of duplicate code.

### 2. Remove JustBashSandbox for Production

**Finding:** `JustBashSandbox` duplicates OMPv1 native isolation.

**Resolution:** Keep for local dev convenience, but document that OMPv1 native isolation (Apfs, Btrfs, ZFS) is preferred for production.

### 3. Use OMPv1 AsyncJobManager

**Finding:** Extension orchestrator could integrate with OMPv1's async job infrastructure.

**Resolution:** Documented as future improvement — the orchestrator should use OMPv1's `AsyncJobManager` for durable execution.

## Summary

| Friction Type | Finding | Resolution |
|---|---|---|
| **False duplicate** | Anthropic Advisor Tool vs Watchdog | ✅ Kept both — different products (see §1) |
| **Duplicate abstraction** | JustBashSandbox path restrictions | ⚠️ Keep for local dev, prefer OMPv1 native |
| **Incorrect claim** | Two-layer isolation equivalence | ✅ Corrected documentation |
| **Shallow wrapper** | Agent SDK wrappers | ✅ Justified — optional peer deps |
| **Lifecycle overlap** | Session management | ✅ Different boundaries, no overlap |
| **Lifecycle overlap** | Async jobs | ⚠️ Should integrate with OMPv1 AsyncJobManager |
| **Dependency complexity** | 12 packages | ✅ Correct structure |
| **Code duplication** | Structured CLI adapters | ✅ Consolidated into base class |
