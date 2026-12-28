# Verification Research 1: Audit, Invariants and Boundary

Date: 2026-12-27. Baseline: this repository at `ef2419b91f4621336bf31c7479ef8a20487a33dc`, OMP2 (`blyzer/oh-my-pi`) at `933ee80425fe20f1e4c3cd6706d55602ad092509`, `blyzer/omp-delivery` at `093b33067c8ef580a7d3b98a79c1a37e170e63f7`, OMPv1 19.8.14 from npm.

Parts: this file (deliverables 1, 2, 4, 10), [21](21-verification-options.md) (3, 6, 8, 9, 15), [22](22-verification-experiments.md) (7), [23](23-verification-implementation-plan.md) (5, 11, 13, 14). Proposed ADRs (12) are ADR-011 to ADR-018 in [14](14-architecture-decisions.md).

> **Update, same day:** F1 and F9 are fixed in #63 (`cloudflare` 0.5.4, `core` 0.5.5). F2 is fixed too: each adapter now declares only what it does. This audit describes the baseline before those fixes.

## Decision in short

The minimum sufficient architecture is **explicit contract tables, one narrow property-test suite, and a scheduled drift check**. Of the twelve layers, only L2 justifies a new dependency (`fast-check`, development only). L9 is worth running on demand. No solver, proof system, model checker, fuzzer or concurrency tool is justified, and nothing about verification skills belongs here.

The larger problem is not a missing tool. The capability registry that looks like the source of truth is **not used at runtime**, while the limits that are enforced have no boundary tests.

## 1. Architecture and ownership

TypeScript only (no Rust or Python files), run by Bun, published as source: 31 packages.

| Kind of capability knowledge | Where | Used at runtime? |
|---|---|---|
| Static provider metadata | `CapabilityRegistry`, `packages/core/src/providers/capabilities.ts` (16 providers, hand-copied model lists) | **No.** Seven provider packages build it; none calls it. Five say so with `void eligibility` |
| Compatibility predicates | `BatchEligibility.evaluate`, `packages/core/src/batch/eligibility.ts`; `isModelEligibleForBatch` | **No.** Only tests call them |
| Beta feature metadata | `BetaFeatureRegistry`, `packages/core/src/features/beta-features.ts` | **No.** The live values are in `packages/anthropic/src/direct-http.ts` |
| Harness capabilities | `capabilities()` in each adapter; `checkCapability` and `requireCapability`, `packages/harness/src/driver.ts` | Public library API. No caller here except tests |
| Batch limits and wire contracts | `BatchLimits` and `validate()`, `packages/core/src/batch/client.ts`; each `batch-client.ts` | **Yes** |
| Dynamic discovery | `createTableRegistrar`, `packages/core/src/providers/table-registration.ts`; `packages/anonymous-providers/src/rows.ts` | **Yes**, for two opt-in rows. OMP owns the cache |
| Overrides | `getPluginSetting`, `packages/core/src/plugin-settings.ts` | **Yes**, for this project's switches. They never override model capabilities |

So the repository is a mix: executable wire contracts and a little discovery, plus static metadata that nothing reads.

### Responsibilities

"Host" means OMPv1's `pi-catalog` today and OMP2's `crates/catalog` later.

| Responsibility | Owner | In this repository |
|---|---|---|
| Provider discovery | Host | Anonymous rows only |
| Model identification, aliases, unknown models | Host | None |
| Metadata normalization | Host | `rows.ts` for its own rows |
| Provider feature mapping | Host for chat | Batch and maker server tools |
| Capability compatibility, cross-provider compatibility | Host | Inert duplicate |
| Context and output limits | Host | Own rows only |
| Reasoning effort | Host | Passed through as text; the provider decides |
| Tool calling, multimodal, streaming | Host | None for chat |
| Structured output, prompt caching | Host | Inert duplicate in the registry |
| Provider extensions | This repository | Batch, server tools, harnesses |
| Overrides | Host for models | Own settings only |
| Freshness | Host (OMPv1: two-hour cache lifetime) | A dated comment |
| Provider API evolution | Shared | Yes, for the endpoints it calls itself |
| Fallback, routing, capability filtering | Host | None |

## 2. Existing verification

| Check | State |
|---|---|
| `tsc --noEmit`, `strict` | 0 errors. Tests are excluded from the type check |
| `bun test` | 688 tests, 33 files, 29.5 s, 184 MB peak |
| CI | Type check, tests, publish dry run, CodeQL, Copilot review. The last 14 CI runs took 53–101 s |
| Contract fixtures | Inline in `tests/batch-providers.test.ts` and `tests/agent-loops.test.ts`. Two come from live Cloudflare replies; provenance is in comments only |
| Drift detection | `tests/model-defaults.test.ts`, a hand-kept list of retired ids |
| Lint, coverage, property, mutation, scheduled checks | None |

[17-verification-plan.md](17-verification-plan.md) describes an older state (184 tests, packages since removed). This audit replaces its baseline.

### What historical defects say

| Defect | Commit | Would have been caught by |
|---|---|---|
| Wrong Anthropic batch path, results format, end state and `x-api-key` header | `b7bfe7b` (#47) | Fixture written from the docs |
| Retired beta headers and default models | `b7bfe7b` (#47) | Scheduled drift check |
| Wrong wire names for xAI, Mistral and OpenRouter tools | `b7bfe7b` (#47) | Fixture written from the docs |
| Agent classes for chat APIs that do not exist | #50 | Fixture written from the docs |
| ACP client that did not speak ACP | `27b78db` (#51) | Fixture written from the specification |
| Cloudflare `gpt-oss` answers in an undocumented shape | `69621cf` (#56) | **Live response only** |
| Llama 3.3 continues the prompt; numeric answers arrive parsed | `59a2696` (#57) | **Live response only** |

Most defects were wrong facts about a provider. A solver or proof would have proved the wrong fact consistently.

### Input from outside, and who parses it

| Input | Parser | Tested today | Added by the plan |
|---|---|---|---|
| Provider batch replies and result files | `JSON.parse`, then our code | Fixtures | Faults, result-line table |
| Public model lists | `JSON.parse`, then `rows.ts` | Fixtures | Table and properties |
| `.batch-store.json` | `JSON.parse`, then `parseStore` | Locking, damaged JSON | Property, session model |
| Message text in Llama 3.3 prompts | `llamaPrompt`, hand-written | One example | Property |
| ACP messages from agent programs | Line split and `JSON.parse`, `packages/harness/src/protocol/` | Scripted agents | None. **Gap:** no property for message chunks cut at any point |
| Events from Codex, Claude, Copilot, Muse and OpenCode | Each maker's SDK | Stand-ins | None |
| `models.yml`, `config.yml` | Bun's YAML parser, then field checks | Examples | None; the user's own files |

## 4. Invariant catalog

Result: **Holds** and **Fails** were tested. **n/a** means the repository does not own it.

| # | Invariant | Result | Evidence |
|---|---|---|---|
| I1 | Unsupported is never reported as supported | **Fails** | F2: four harness adapters. The registry also accepts any id that contains `gpt` or `claude` (inert) |
| I2 | Unknown differs from unsupported | **Fails**, inert | `supportsBatch()` returns `false` for both. Azure is `supported: false` while its note says it depends on configuration |
| I3 | Normalization preserves meaning | Holds for `connectionKey` (P12). Not shown for model rows beyond P9–P11 | See the normalization table in [22](22-verification-experiments.md) |
| I4 | Incompatible models are not compatible | Holds in the data; **fails** in the predicate | P4 holds; P1 fails (inert) |
| I5 | Provider features are not generalized | Holds, with one error | xAI's flat 20% discount covers only seven listed models |
| I6 | Limits are consistent | **Fails**, latent | F4 |
| I7 | Aliases resolve deterministically | n/a | Host |
| I8 | Overrides follow documented precedence | Holds | All 4,096 combinations of six sources |
| I9 | Unsupported reasoning is rejected | n/a | Passed through; the provider answers with an error |
| I10 | Tool support is not inferred | n/a | No inference exists |
| I11 | Structured-output restrictions are accurate | **Fails** | F2, Codex |
| I12 | Refresh cannot corrupt saved state | Holds, one gap | 20,736 two-session traces without a violation; a deleted job can return (F6) |
| I13 | Invalid external metadata is rejected safely | Partly | Never throws (P8), but accepts bad limits (F4) |
| I14 | Serialization preserves meaning | Holds | P16 |
| I15 | Equivalent predicates agree | Holds | P2: both share the same wrong rule |
| I16 | A provider failure never becomes a success | Holds for submission, status and download faults, with two exceptions | 91 of 96 and 14 of 14 faults; F7, F10 |
| I17 | An unclear outcome is not reported as a failure | **Fails** | F9 |
| I18 | A message cannot create a turn of its own | **Fails** | F1 |

### Findings

| # | Finding | Reachable today? | Severity |
|---|---|---|---|
| F1 | `llamaPrompt` in `packages/cloudflare/src/batch-client.ts` removes chat markers once. `<\|start_<\|eot_id\|>header_id\|>` becomes a real marker, so text inside a Llama 3.3 batch message can add its own `system` turn | Fixed in `cloudflare` 0.5.4. In 0.5.3 **yes**, when a message contains untrusted text | High |
| F2 | Harness adapters declare what they do not do. **Codex:** `structuredOutput` (nothing reads `outputSchema`), `resumption` and `persistentSessions` (no `resume()`). **Muse Code and OpenCode:** `liveSteering` (`send()` is empty), `resumption` and `persistentSessions` (sessions live in memory; `types.ts` defines both as surviving a restart). **Codex and Claude Code:** `permissionHandling`, while `approve()` is empty. Six declarations of `workspaceIsolation` have no code behind them. Claude Code reports the protocol `acp` but uses the Agent SDK | Yes, for programs that use the adapters as a library. OMP's tools do not read these flags | Medium |
| F3 | Batch rules without a test. With the request-count, size and id-length checks removed, **the whole suite still passes**. The same holds for a missing batch id, an empty request id, cancelling a finished job, and the rule that a result needs a 2xx status. Anthropic's documented id pattern (`^[a-zA-Z0-9_-]{1,64}$`) is not checked before sending. Mistral's own pages disagree on its one-million limit: per batch, or pending per workspace | A regression would go unnoticed; the code itself is right today | Medium |
| F4 | `limits()` and `textModalities()` in `rows.ts` accept output above context, zero, negative and fractional limits, and report an image-only model as taking text | Fixed in `anonymous-providers` 0.1.2. Before it, not in practice: none of the 28 models kept from the live lists on 2026-12-27 is affected | Low |
| F5 | The registry, the eligibility check and the beta registry are inert, and less complete than the clients. Wired in as they are, they would accept wrong models and cap xAI, Mistral, OpenRouter and Cloudflare batches at 1,000 requests  They are deprecated since `core` 0.5.7 | No | Maintenance |
| F6 | A damaged entry in `.batch-store.json`: `{}` makes listing jobs throw. `null` is worse: the jobs after it are not shown, and the next save moves the whole file to a `.corrupt` copy, so valid jobs leave the main file. Separately, a deleted job returns when another session saves it, but no production code deletes jobs | First part fixed in `core` 0.5.6; before it, only with a damaged file | Low |
| F7 | A provider status named like a built-in object property (`constructor`) is read as a known state, in the clients that use `STATES` or a similar lookup | Fixed in `core` 0.5.6 and `openrouter` 0.5.3. Before them, only if a provider sent that name | Low |
| F8 | Re-registering a provider leaves its removed features visible through `getFeature` | No (inert) | Low |
| F9 | When the reply to creating a batch is lost (timeout, broken connection, 5xx, cut-off body), the job is marked `failed` with no batch id. The provider may have created it and may bill it. The user cannot follow or cancel it from here, is not warned, and may pay twice by submitting again | Fixed in `core` 0.5.5. Before it, **yes** | **High** |
| F10 | A result line with status 200 and an error object in its body counts as a success | Fixed in `core` 0.5.6, together with an error on the choice (`choices[0].error`), which OpenRouter documents. Before it, only if a provider sent that; not seen | Low |

## 10. OMP2 boundary

- **No dependency either way.** Neither OMP2 nor `omp-delivery` refers to this repository. Unpublished users could not be checked.
- **OMP2 already models this better.** `Availability` in `crates/catalog/src/capability.rs` separates `Unsupported`, `Unknown`, `Native` and `Emulated`, with provenance and confidence in `model.rs`. Its resolver refuses unknown and unsupported for different reasons.
- **OMP2's ADR 0084**, placement 5 (a typed capability table in core), is still undecided. If accepted with batch axes, facts from here could be offered as a sourced contribution to that catalog.
- **The same ADR accepts a job ledger in OMP2's core** (placement 3): a durable record of remote batch jobs. It is not built and has no contract yet. When it is, it takes over the role of `BatchStore` for OMP2 users.
- Server-tool metadata has no destination in OMP2 today: its `AGENTS.md` locks out vendor server-side tools. ADR 0084 records the conflict with placement 2 as an open owner decision.

Keep these separate:

| Concept | Owner |
|---|---|
| Model and provider features | Host catalog; this repository for its own endpoints |
| Tool availability | Host tool registry |
| Verification frameworks and project requirements | The project being verified; OMP2's `crates/driver/src/verification` |
| Skill activation | Host |
| User authorization | Host. This repository only declines or forwards harness requests |
| Durable batch job state | This repository for OMPv1; OMP2's job ledger once it exists |

**Decision: make no verification-skill change here.** There is no consumer, a static claim could not count as evidence in OMP2's gates, and a copy would drift.
