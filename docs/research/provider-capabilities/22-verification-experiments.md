# Verification Research 3: Experiments

Date: 2026-12-27. Everything ran in a separate clone of `ef2419b`, on Linux with 4 cores, Bun 1.4.5 and Node 22.24.0. Production files were not changed. No paid or authenticated provider call was made; two public anonymous model lists were read.

## Harnesses

They are in [`../evidence/capability-verification/`](../evidence/capability-verification/), named so that `bun test` does not pick them up. To run one:

```bash
bun add -d fast-check@5.0.1   # in a throwaway copy
bun test ./docs/research/evidence/capability-verification/properties.harness.ts
bun ./docs/research/evidence/capability-verification/marker-cleaning.ts   # the files without "harness" are scripts
bun add -d @oh-my-pi/pi-catalog@19.8.14   # only for catalog-differential.ts
```

| Harness | Lines | Time | Peak memory | Result |
|---|---|---|---|---|
| `properties` (17 properties, mostly 1,000 or 5,000 runs) | 89 | 0.24 s | 102 MB | 10 hold, 7 fail |
| `faults` (8 clients × 12 faults) | 21 | 0.10 s | 65 MB | 91 hold, 5 fail |
| `store-model` (20,736 exhaustive traces, 1,000 random) | 26 | 1.35 s | 80 MB | Exhaustive holds; random finds the returning deleted job |
| `precedence` (4,096 combinations) | 15 | 0.20 s | 65 MB | Holds |
| `store-processes` (8 processes × 25 saves, 6 rounds) | 5 | 0.3 s a round | – | 200 of 200 jobs every time, with and without a stale lock |
| `result-faults` (2 clients × 7 download faults, 4 unclear replies) | 42 | 0.10 s | 63 MB | 14 hold, 4 fail (F9, F10) |
| `decision-table` | 22 | 0.03 s | 33 MB | 36 cases: 30 hold, 6 need the proposed F4 fix |
| `marker-cleaning` | 12 | – | – | One pass with a stack is safe and fast; see below |
| `drift` | 8 | 0.4–0.8 s a source | – | Two sources read correctly, one page misread |
| `catalog-differential` | 17 | – | – | Every declared model exists in OMP 19.8.14's catalog |

Since #63, P15 and the three lost-reply cases hold, and some submit cases in `faults` fail because they still expect the old `failed` status. On the baseline, five harnesses are expected to partly fail on the current code: they show the findings. The times are for the first run; `properties` now uses 600 runs and a separate store file for P15, because sharing one file made that property slow once it held.

Effort was not timed. All harnesses together are about 260 dense lines. In CI they would add about 3 seconds to a 30-second suite. When a provider changes, the decision table, the fixtures and the fault replies need an update; the properties do not.

### Faults

| Fault | Submit | Status | Download |
|---|---|---|---|
| 401, 429, 500, unknown host | Error, job `failed` | Error, job unchanged, try again | Error, nothing saved, a retry succeeds |
| Timeout, lost connection, 5xx, cut-off reply | **Should be "outcome unknown"; today `failed` (F9)** | As above | As above |
| HTML, `null`, `[]`, `{}` | Error, job `failed` | As above | As above |
| Unknown status name | – | Error, job unchanged | – |
| Missing lines | – | – | The missing requests are listed as failed |
| Conflicting metadata | – | – | Host-owned for models; limits in `rows.ts` (F4) |
| Stale cache, interrupted refresh | Host-owned | Host-owned | Host-owned |

No fault turned a failed batch into a successful one. A failed check leaves the job as it was, so no new fallback policy is needed.

### All properties

| Kind | Property | Result |
|---|---|---|
| Consistency | P2 the evaluator and the registry agree; P4 no model both compatible and incompatible; P5 supported means an endpoint exists | Hold |
| Exhaustive | P7 every job state can reach an end | Holds |
| Robustness | P8 model rows never throw; P14 a success needs a 2xx status and no error | Hold |
| Equivalence, canonicalization | P12 `connectionKey` | Holds |
| Metamorphic | P11 unrelated fields change nothing | Holds |
| Idempotency | P13 `toBoolean` | Holds |
| Round trip | P16 store | Holds |
| Precedence | `precedence` harness | Holds |
| Determinism | Not tested separately: the functions are pure and take no time or random input, except job ids | – |
| Failing | P1, P3, P6, P9, P10, P15, P17 | Below |

## Counterexamples

| Property | Smallest example | Tests needed |
|---|---|---|
| P15 message cannot add a turn (F1) | `<\|start_` + `<\|eot_id\|>` + `header_id\|>` | 55 |
| P17 damaged store never breaks later use (F6) | `{"jobs":[{"id":[],"job":null}]}` | 7 |
| P9 limits consistent (F4) | A listing entry whose output limit exceeds its context | 49 |
| P10 no text input reported as text (F4) | `input_modalities: ["image"]` | 145 |
| P1 only listed models are eligible (F5) | Any other id containing `claude` or `gpt` | 5 |
| P3 unknown differs from unsupported (I2) | An unregistered provider | Direct check |
| P6 re-registering drops old features (F8) | xAI registered again without features | Direct check |

F1 was also run through the real `CloudflareBatchClient`: the prompt sent for one user message contained a second turn with the role `system`.

F1 and F4 were suspected from reading the code; the properties confirmed them and gave the small examples. F6 and F7 came from the harnesses. F2, F3 and F5 came from reading, comparison with the documentation, and mutation testing. F9, F10 and part of F2 came from an independent review of this research, and were then reproduced.

**Reproducibility:** `fast-check` prints a seed and a path that replay a failure. It does not store failures, so each one found should become an explicit case in a table.

## Mutation testing

StrykerJS 10.2.0 with its command runner, running only the named test files.

| File | Tests used | Mutants | Caught |
|---|---|---|---|
| `providers/capabilities.ts`, methods only | capabilities, eligibility, batch | 34 | 65% |
| `batch/eligibility.ts` | same | 112 | 59% |
| `batch/state-machine.ts` | same | 16 | 50% |
| `batch/client.ts` | batch, batch-providers, review-regressions | 278 | 71% |
| `anonymous-providers/src/rows.ts`, parsing | anonymous-providers, table-registration | 66 | 65% |
| `providers/table-registration.ts` | same | 177 | 76% |

Effect of adding tests to the last two:

| Added | Lines | `rows.ts` | `table-registration.ts` | Stryker time |
|---|---|---|---|---|
| Nothing | – | 65% | 76% | 14 s |
| Four listing properties and three others | 35 | 76% | 77% | 84 s |
| **Decision table** | **22** | **100%** | **95%** | **13 s** |

The last two rows measured `rows.ts` with the proposed F4 fix applied (82 mutants instead of 66). On that version the existing tests alone also catch 65%, so the comparison holds. It is not a contest between methods: the table is about 5,000 characters against 3,300, was written for both files, and only one property concerned `table-registration.ts`. The times are not directly comparable: the runs used different concurrency and shared the machine with other work.

Survivors in `batch/client.ts` that are **real gaps**: the missing batch id (line 84), cancelling a finished job (162), the size, count and id checks (172, 190, 195, 197), results for a failed batch (237), and the success rule in `parseResultLine` (272), which matters most. The other survivors were not all examined; many are message wording or the hash function. Of the 8 left in `table-registration.ts` after the decision table, at least the ones on lines 82 and 132–133 do not change results.

## Other tools

| Tool | Setup | Result |
|---|---|---|
| Jazzer.js 4.0.0 | 30 MB. The store logic had to be copied into plain JavaScript | 623,451 runs in 15 s, 206 MB, 4 coverage points, crash (F6) not found. It started from nothing, while the `fast-check` generator already builds the right shape. With raw text `fast-check` misses it too, so this says nothing about which tool is better |
| z3-solver 5.5.0 | 40 MB | Answered the eligibility question in 131 ms after an 88 ms start, 153 MB. The answer is visible in one line of code |
| `@hughescr/stryker-bun-runner` 1.9.0 | 143 packages with Stryker | Did not get past its first run in the one configuration tried |

## Prototype fixes

**Marker cleaning (F1).** Repeating the current replacement until nothing changes is correct but slow on hostile input: 400 KB of nested markers blocked the process for 8.6 s. One pass that keeps its output and removes a marker as soon as it is complete took 47 ms, left no marker in 100,000 random texts, and gave the same result. On 10 MB of ordinary text it took 1.3 s against 11 ms, so it should run only when the text contains `<|`.

**Drift check.** OpenRouter's model list and Mistral's specification were read correctly in under a second each; Mistral's seven batch states match ours. The first attempt at Anthropic's deprecations page took *recommended replacements* for deprecated models in 5 of 15 cases. Pages need more care than specifications.

Five small edits in the copy (13 lines added, 6 removed) fixed F1, F4, the first part of F6 and the prefix match. The affected properties then held and 135 tests in the five related files passed. P3 and P6 were left failing: they concern inert code that ADR-012 proposes to remove.

## Reference catalog

- OMP 19.8.14 lists 6,772 models from 92 providers and contains all 37 models that the registry declares for Anthropic, OpenAI and Google.
- It also has 25 models whose output limit exceeds their context. It is a second opinion, not the truth.
- The version locked in this repository (19.0.1) lacks two of our current defaults: `claude-opus-5-6` for Anthropic and `anthropic/claude-sonnet-5.6` for OpenRouter. A comparison must use the newest catalog, or it raises false alarms.

## Limits of these results

- Nothing here shows that a provider behaves as documented.
- Mutation scores depend on the tests selected. For the size, count and id checks and lines 84, 162, 195 and 272, the full suite was also run and still passed.
- Timings are single runs on one machine.
