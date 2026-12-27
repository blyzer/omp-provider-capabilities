# Verification Research 2: Layers, Tools, Cost and Benefit

Date: 2026-12-27. Measurements come from [22](22-verification-experiments.md); finding numbers (F1–F10) from [20](20-verification-audit.md).

## 3. Twelve-layer decision matrix

Benefit and cost are scored separately, 0 to 5, for **this** repository. Days are estimates for one developer and are judgement, not measurement.

| Layer | Existing coverage | Verdict | Benefit | Cost | Days | Reason |
|---|---|---|---|---|---|---|
| L0 Static analysis | `tsc` strict | **Optimize** | 2 | 1 | 0.25 | Three stricter flags give 0 errors today. Biome's 97 findings contain no confirmed bug |
| L1 Unit and contract | 688 tests | **Optimize** (primary) | 5 | 2 | 2 | A table written for two files raised the mutants caught from 65% and 76% to 100% and 95% |
| L2 Property-based | None | **Adopt**, narrowly | 3 | 1 | 0.5 | Gave minimal examples for F1, F4 and F6 |
| L3 Stateful | Example tests | **Partition** | 2 | 1 | 0.25 | One two-session store model is enough. Nothing else here holds shared mutable state |
| L4 Fuzzing | None | **Reject** | 1 | 3 | – | Node only, 30 MB, and overlaps with L2. See the boundary table in document 20 |
| L5 Concurrency | File lock tests | **Reject** tools | 1 | 3 | – | Loom and Shuttle are for Rust. Eight real processes lost none of 200 jobs, six times |
| L6 Symbolic, model checking | None | **Not applicable** (Kani, CrossHair, Stateright); **Defer** Quint | 1 | 4 | – | 11 states and 121 pairs are enumerated in under a millisecond |
| L7 Constraint solving | None | **Reject** | 0 | 3 | – | Every predicate is list membership or a comparison. Z3 adds 40 MB and 153 MB of memory |
| L8 Formal verification | None | **Reject** | 0 | 5 | – | Finite rules are enumerated in full; the wrong facts came from providers |
| L9 Mutation | None | **Adopt on demand** | 4 | 2 | 0.5 | Showed that the enforced limits are untested. Too noisy for a merge gate |
| L10 Differential, metamorphic | None | **Adopt**, structured sources first | 3 | 2 | 1 | A prototype read two public sources in under a second each. It misread a web page. It found no defect today, so the benefit is a judgement from history |
| L11 Fault injection | Mocked `fetch` | **Optimize** | 3 | 1 | 0.25 | 110 fault cases in 0.2 s; found F7, F9 and F10. A mock of `fetch` is enough; Toxiproxy is rejected |

Security: L2 and L10 matter most. F1 is a boundary between user text and instructions, which is the kind of rule a property states well.

### Adopted layers in more detail

| Layer | Classification risk | Provider risk | Security | Dependencies | CI time | Upkeep | Friction |
|---|---|---|---|---|---|---|---|
| L0 | Low effect | None | None | None | None | None | Low |
| L1 | **Main defence** | High with fixtures | Id and size limits | None | Under 1 s | One row per provider change | Low |
| L2 | Finds unlisted cases | None | **Prompt boundary** | 2 packages, 0.8 MB | Under 1 s | Low; generators follow the data shape | Medium: counterexamples need reading |
| L3 | None | None | None | None | About 1.5 s | Low | Low |
| L9 | Shows gaps | None | Shows untested checks | 143 packages in its own job, none in the repository | On demand | None | Medium: survivors need judgement |
| L10 | Outdated facts | **Main defence** | No secret needed | None | Weekly, minutes | Source formats change | Medium: false alarms |
| L11 | Failure read as success | Medium | Failures never grant anything | None | Under 1 s | One row per new endpoint | Low |

No adopted layer adds runtime cost.

## 6. Technology comparison

Versions from the package registries on 2026-12-27.

| Tool | Version, date | Licence | Fit with TypeScript on Bun | Verdict |
|---|---|---|---|---|
| `tsc` flags | 5.9.3 installed | Apache-2.0 | Built in. `noUncheckedIndexedAccess` gives 40 errors, `exactOptionalPropertyTypes` 54, `noUnusedLocals` 15 | **Optimize** with the three flags that give 0 |
| Biome | 2.6.12, 2026-12-22 | MIT or Apache-2.0 | Runs | **Defer** |
| ESLint with typescript-eslint | 10.17.0, 8.77.0 | MIT | Fits TypeScript 5. Not run | **Defer**, until a lost-promise bug appears |
| fast-check | 5.0.1, 2026-12-17 | MIT | Runs inside `bun:test`. Needs a namespace import, and in version 5 `assert` returns a promise that a test must return or await. 780 KB with its one dependency | **Adopt** |
| QuickCheck, proptest, Hypothesis, Bolero | – | – | Other languages | **Not applicable** |
| Jazzer.js | 4.0.0, 2026-04-15 | Apache-2.0 | Node only by its documentation; 30 MB | **Reject** |
| StrykerJS, command runner | 10.2.0, 2026-12-18 | Apache-2.0 | Works with `bun test` | **Adopt on demand** |
| `@hughescr/stryker-bun-runner` | 1.9.0, 2026-12-22 | Apache-2.0 | Ran the whole suite despite the file filter I set, and timed out | **Defer** |
| Quint, TLA+ | 0.35.1, 1.8.0 | Apache-2.0, MIT | Check a model, not our code | **Defer** |
| z3-solver | 5.5.0, 2026-12-05 | MIT | Ran under Node | **Reject** |
| cvc5, Varisat | 1.5.0, 0.2.2 (2020) | BSD, MIT or Apache-2.0 | No npm package for cvc5; Varisat is dormant Rust | **Reject** |
| Kani, Creusot, Verus, Loom, Shuttle, Stateright | – | – | Rust | **Not applicable** |
| CrossHair | 0.0.118 | MIT | Python | **Not applicable** |
| Lean 4, Dafny | 4.37.1, 4.11.0 | Apache-2.0, MIT | Need a hand-written model, or generated code we would not ship | **Reject** |
| LemmaScript | 0.6.25, 2026-12-27 | MIT | Proves annotated TypeScript through Dafny or Lean; calls itself a tech preview | **Defer** |
| gdp-wired | 0.75.1, 2026-12-24 | MIT | Proves stateful rules such as budgets and caps in TypeScript. First published 2026-10-16, 111 releases since. Its proof covers a rule written in its own form | **Defer** |
| MSW, nock | 3.0.13, 15.0.7 | MIT | A replaced `fetch` already does the job | **Reject** |
| Pact | 17.1.6 | MIT | Providers would not verify our contracts | **Reject** |
| Toxiproxy | 2.13.0 | MIT | A separate proxy process | **Reject** |

gdp-wired, LemmaScript, Quint, MSW and nock were assessed from their documentation. They were not run: this environment's permission check blocked a combined trial of new packages, and it was not retried.

### Questions the brief asked

- **Should property testing be the main addition?** No. Capability rules here are mostly small mappings, which a table covers fully and readably. Properties add value where nobody can list the inputs: prompt text, outside metadata and damaged files.
- **Would symbolic verification find what properties miss?** Not here. The finite rules (state machine, 4,096 override combinations) are already checked completely by enumeration.
- **Does compatibility need a solver?** No. There are no combinations to solve. If routing ever needs that, it belongs in OMP2.
- **Does metadata need provenance and freshness?** Yes, for provider facts that the code enforces: a source link, the date checked, and whether it is documented or observed. Dates should inform the scheduled check, never change behaviour at runtime.

## 8. Cost and benefit in short

| Option | Finds | Days | Recurring cost |
|---|---|---|---|
| Recommended stack | By itself: F1, F4, F6 (properties), F7, F9, F10 (faults), F3 (mutation). F2 and F5 were found by reading; tests only keep them fixed. Historical defects: five of seven kinds | 8.75, including the fixes | Under 5 s per pull request; one weekly job |
| Recommended stack plus a formal pilot | The same | 4 to 8 more | A fast-moving tool and a second description of each rule |
| Nothing | – | 0 | Provider changes are found by users, as in #56 and #57 |

## 9. Recommended stack

1. **Contract tables** in `bun:test`, for each limit, parser and listing rule, with values on both sides of every boundary.
2. **Sourced provider facts** kept once, beside the client that enforces them.
3. **One property file** with `fast-check`: prompt safety, external listings, store recovery, unrelated metadata.
4. **One two-session store model** and one exhaustive settings test, both without a new tool.
5. **A weekly drift check** against public sources, without credentials.
6. **Mutation testing on demand** for a changed contract file.

## 15. Rejected and deferred

| Candidate | Verdict | Look again when |
|---|---|---|
| Z3, cvc5, Varisat | Reject | Compatibility depends on combinations that cannot be listed |
| Verus, Creusot, Kani, Loom, Shuttle, Stateright, CrossHair | Not applicable | Never, while the code is TypeScript |
| Lean 4, Dafny | Reject | – |
| gdp-wired, LemmaScript | Defer | This repository enforces a money or permission budget, and the tool has been stable for six months |
| Quint | Defer | The batch store becomes a protocol between machines |
| Jazzer.js | Reject | A hand-written parser for untrusted binary or text input is added |
| Bun-specific Stryker runner | Defer | It honours a test-file filter |
| Biome, ESLint | Defer | A bug appears that a rule would have caught |
| MSW, nock, Pact, Toxiproxy | Reject | – |
| Deleted jobs that return (F6) | Defer | A command that deletes jobs is added |
| Property for ACP message chunks | Defer | A framing bug appears, or the protocol code changes |
| Live provider calls on pull requests | Reject | – |
| Verification-skill metadata | Reject | OMP2 names a consumer and a contract for it |
