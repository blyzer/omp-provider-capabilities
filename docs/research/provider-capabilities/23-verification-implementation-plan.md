# Verification Research 4: Contract Strategy, CI and Implementation Plan

Date: 2026-12-27. After this plan was written, WP1 and WP2 were implemented in #63, and then WP3 and the batch-limit part of WP7. Nothing else is. Each remaining work package needs the owner's approval. ADR numbers refer to [14](14-architecture-decisions.md); findings to [20](20-verification-audit.md).

## 5. Provider contract strategy

Every provider fact has one of three origins, and they must stay distinguishable:

| Origin | Meaning | Where it lives |
|---|---|---|
| `documented` | A provider page or specification says so | Constant beside the client, with a link and the date checked |
| `observed` | A real reply showed it | Fixture with the model and date, secrets removed |
| `override` | The user set it, for example `DASHSCOPE_BATCH_BASE_URL` | Settings; never written back as a fact |

Rules:

1. When documentation and observation disagree, support both and keep both fixtures, as #56 does.
2. Name fixtures by provider and response shape, for example `cloudflare/gpt-oss.results.json`. Providers here do not version these APIs usefully: several specifications always say `1.0.0`.
3. A fixture is replaced only by a newer observation. An old shape stays while a provider may still send it.
4. Unknown is written as unknown. A missing limit means "not checked before sending", never "no limit".
5. Copy facts and API replies, not documentation pages.

Public sources that answer without a key:

| Provider | Source |
|---|---|
| OpenRouter | `openrouter.ai/openapi.json`; `/api/v1/models`, with expiry dates (23 of 464 models had one) |
| Mistral | `docs.mistral.ai/openapi.yaml` |
| Together | `docs.together.ai/openapi.yaml` and its deprecations page |
| OpenAI | Public `openai-openapi` repository; deprecations page |
| Anthropic | Release-notes feed; model lists on the feature pages |
| Cloudflare | Batch input schema of each model. Its output schema for `gpt-oss-20b` is empty, so it would not have shown #56 |
| xAI | Batch page only; its specification omits batches |
| Qwen | Web pages only |

**Live checks** stay outside CI. They need the owner's explicit approval each time, a key stored as an environment secret, at most two prompts per model, and a stated spending limit. The reply, without account data, becomes an `observed` fixture.

## 11. CI strategy

| Stage | What runs | Budget | Credentials |
|---|---|---|---|
| Local | `bunx tsc --noEmit`; the affected test files | 10 s | None |
| Pull request | Type check and `bun test`, including tables, properties, store model and settings enumeration | At most 5 s more than today | None |
| On demand (`workflow_dispatch`) | StrykerJS for the files named | 10 min | None |
| Weekly | Drift check: public sources, newest OMP catalog, retired and expiring defaults | 5 min | None |
| Release | The existing publish dry run | As today | Token only in the publish step on `main` |
| Live | By hand, as above | Agreed each time | Owner's key |

- **Reproducing a failure:** properties use a fixed seed on pull requests. The printed seed and path replay a failure. The weekly job uses a new seed.
- **Drift is a report, not a gate.** The weekly job fails visibly and prints the difference. It never edits files and never blocks a pull request.
- **Mutation scores are not a gate.** The owner reads the survivors for the changed contract.

## 13. Work packages

Test-only and production changes are separate, so each can be reverted alone.

Unless stated otherwise, a package is rolled back by reverting its commit, and by a new patch release if it was published. New text shown to users needs its translations.

### Production fixes

**WP1. Stop forged turns in Llama 3.3 batches** (F1, ADR-013) — done in #63
- Change: `llamaPrompt` in `packages/cloudflare/src/batch-client.ts`. Remove markers in one pass, as `linear` in `marker-cleaning.ts` does, and only for text that contains `<|`. Do not repeat the replacement: that is slow on hostile input. Patch release of `cloudflare`.
- Tests: nested, split and repeated markers in `tests/batch-providers.test.ts`.
- Accept when: every generated prompt has exactly one header per message plus the final one, and 400 KB of nested markers take under one second.

**WP2. Do not call an unclear outcome a failure** (F9, ADR-018) — done in #63. A 408 also counts as unclear; a connection that never opened is a plain failure
- Change: `submit()` and `http()` in `packages/core/src/batch/client.ts`. A refusal (4xx) before or at creation stays `failed`. After the creation request was sent, a timeout, broken connection, 5xx, unreadable reply or missing id keeps the job in `submitting`, with a warning that the batch may exist and that the provider's dashboard should be checked before sending again. `batchId()` already words this for an interrupted session. A failed file upload stays `failed`, because no batch exists yet.
- Contract change: `submit()` still throws; the stored job differs. `packages/core/src/batch/tools.ts` shows the warning. Patch release of `core`.
- Tests: `result-faults.harness.ts` becomes a test; the submit row of the fault matrix changes to match.
- Accept when: the three lost-reply cases pass for all eight clients, and a 401 or 429 is still `failed`.
- Existing jobs are not changed.

**WP3. Tell the truth about harness capabilities** (F2, ADR-014) — done. Published as patch releases, so that the ACP packages accept the new `harness` without a release of their own
- Change, in `capabilities()`:

| Adapter | Set to `false` |
|---|---|
| `packages/codex/src/codex.ts` | `structuredOutput`, `resumption`, `persistentSessions`, `permissionHandling` |
| `packages/claude-code/src/claude-code.ts` | `permissionHandling`; correct the protocol value |
| `packages/muse-code-harness/src/muse-code.ts`, `packages/opencode-harness/src/opencode.ts` | `liveSteering`, `resumption`, `persistentSessions` |
| All six that declare it, including `packages/harness/src/acp-adapter.ts` | `workspaceIsolation` |

- Tests to change: `packages/muse-code-harness/tests/muse-code.test.ts` (lines 14, 15, 18), `packages/codex/tests/codex.test.ts` (16), `packages/claude-code/tests/claude-code.test.ts` (23).
- New test: a table over all adapters for these six flags. `resumption` must work from a **second adapter instance**; `liveSteering` must reach a running turn. The other flags are out of scope.
- Contract change: library users see new values. Minor release of `codex`, `claude-code`, `muse-code-harness`, `opencode-harness`, `copilot` and `harness`. The ACP packages need a release only if the new `harness` version falls outside their range.

**WP4. Check external model lists** (F4, ADR-015) — done in #68
- Change: `limits()`, `textModalities()` and `textModel()` in `packages/anonymous-providers/src/rows.ts`. Drop entries with impossible limits, no text input or an empty id. Patch release.
- Tests: the six rows of the decision table that fail today.
- Accept when: the 28 models kept on 2026-12-27 are still kept.

**WP5. Survive a damaged batch store** (F6, F7, F10) — done in #68. A file without a list of jobs is kept aside, as an unreadable one is
- Change: `parseStore`, `save()` and `restore()` in `packages/core/src/batch/persistence.ts` skip malformed entries when reading and **write them back unchanged**. The `STATES` lookup in `openai-compatible.ts` and similar ones accept only their own keys. `parseResultLine` treats an error object in a 2xx body as a failure.
- Accept when: P17 holds; with a `null` or `{}` entry, every valid job is listed and stays in the main file after a save.
- Note: the prototype dropped bad entries on saving. That must not ship.

**WP6a. Put enforced facts beside each client** (F3, ADR-012) — 0.75 day
- Change: each `packages/*/src/batch-client.ts` states its limits with origin, link and date. Add Anthropic's id pattern to `BatchLimits`. Record that Mistral's pages disagree about its limit.
- Depends on: WP7.
- Accept when: every enforced limit has an origin, link, date and a boundary test.

**WP6b. Deprecate the three registries** (F5, ADR-012) — 0.25 day
- Change: `@deprecated` on `CapabilityRegistry`, `BatchEligibility` and `BetaFeatureRegistry`; remove the unused objects from seven `packages/*/src/index.ts`. Patch release.

**WP6c. Remove them** (F5, ADR-012) — 1 day, in a later release
- Remove: the three source files; `tests/capabilities.test.ts`, `tests/eligibility.test.ts`, `tests/beta-features.test.ts`; mentions in `README.md`, `docs/i18n/*/README.md` and the nine `docs/i18n/*/packages/core.md`. P1–P6 and `catalog-differential.ts` stop working; they stay as records of this research.
- Contract change: breaks outside users of these exports, so `core` gets a minor release. That falls outside the `^0.5.x` range of **19 packages**, which all need a new range and a release. Do it together with a change that releases them anyway.
- Accept when: no source, test or package document names the classes.
- Rollback: restore the exports; nothing at runtime depends on them.

### Test only

**WP7. Contract tables** (F3, ADR-011) — done in #65 and #68, as `tests/batch-limits.test.ts`, `result-lines.test.ts` and `model-rows.test.ts`
- New: `tests/contracts/batch-limits.test.ts`, `result-lines.test.ts` and `table-registration.test.ts`. The last starts from the 30 rows of `decision-table.harness.ts` that hold today.
- Accept when: removing, or moving by one, any limit check fails a test, and so do the mutants on lines 84, 162, 195 and 272 of `batch/client.ts`.

**WP8. Property, fault and store tests** (ADR-011, ADR-013) — done in #68, as `tests/properties.test.ts`, `batch-faults.test.ts` and `batch-store.test.ts`
- New: `tests/properties.test.ts` (P8–P11, P15, P17), `tests/faults.test.ts`, `tests/store-sessions.test.ts` (length-4 traces without deletion). Add the settings enumeration to `tests/plugin-settings.test.ts`.
- Development dependency: `fast-check` in the root `package.json` only. Always return or await `fc.assert`.
- Depends on: WP1, WP2, WP4, WP5.
- Accept when: under 3 s together, with a fixed seed.

**WP9. Fixtures with an origin** (ADR-016) — 1 day
- New: `tests/fixtures/<provider>/*.json`, each with origin, source and date, and an index of provider by create, status, results, error and cancel. Each cell says documented, observed or missing.
- Accept when: every documented reply in the index has a fixture written from the documentation, every parser test names its fixture, and the live Cloudflare replies are marked `observed`.

### CI

**WP10. Weekly drift check** (ADR-016) — 1 day for structured sources
- New: `scripts/check-provider-contracts.ts` and `.github/workflows/contracts.yml`, with `contents: read` and no secrets.
- Input: default model ids and the enforced limits, read from the clients, not from the registry. Sources: the newest OMP catalog, OpenRouter's list, and the Mistral, Together and OpenAI specifications. Web pages come later, one at a time.
- Accept when: it reports a model removed on purpose from a test copy, and a network failure is reported as "not checked" rather than as drift.

**WP11. Mutation on demand and stricter types** (ADR-011) — 0.5 day
- New: `stryker.config.json` and a manual workflow. The job fetches Stryker at a pinned version; it is not a repository dependency.
- Change: `noImplicitOverride`, `noImplicitReturns` and `noFallthroughCasesInSwitch` in `tsconfig.json`.
- Accept when: the type check passes, and a run on `batch/client.ts` lists its survivors.

Total: 8.75 developer days, of which 1 was planned for WP1 and WP2, and 1 is for WP6c in a later release. These are estimates; none was measured.

## 14. Backlog

| Priority | Item | Why |
|---|---|---|
| Done | WP1, WP2, WP3, WP4, WP5, WP7, WP8 | WP1 and WP2 were reachable in published packages: forged instructions, and batches that may be paid for twice |
| **P2** | WP9, WP10 | Aimed at the most common kind of past defect |
| **P2** | WP6a, WP6b | One home for each fact |
| **P3** | WP11, WP6c | Useful once the tables exist; the removal waits for a wider release |

## Final decision

**Layers that justify a new tool:** L2, with `fast-check`. L9, with StrykerJS, only on demand.

**Layers improved without a new tool:** L0, L1, L3, L10, L11.

**Layers with nothing to add:** L4, L5, L6, L7, L8.

Stop here for approval before any production change.
