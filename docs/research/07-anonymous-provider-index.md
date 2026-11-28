# Anonymous-provider verification index (step 1)

Date: 2026-11-28. Working copy: branch `research/anon-providers`. Classification per the brief; `verified` requires a real anonymous chat completion **and** no restrictive terms.

| # | Provider | Decision | Class | Base URL | Proven models | Owner data (`08-owner-data-crosscheck.md`) | Note |
|---|---|---|---|---|---|---|---|
| 00 | OMPv1 + omp-provider-capabilities inventory | n/a | n/a | n/a | n/a | n/a | `00-existing-omp-inventory.md` |
| 01 | Kilo Gateway | verified | A (+B `anonymous`) +E +G | `https://api.kilo.ai/api/gateway` (alias `https://ai-gateway.kilo.ai/api/v1`) | `kilo-auto/free` (served `baidu/ernie-5.5-flash-preview:free`), `liquid/lfm-3-1.7b:free`, `nvidia/nemotron-3.5-lightning:free` | listed; keyless in freellmapi, `api_key` in dsh/models.dev; **agrees** (class, 200 req/h/IP, training logs); **differs**: `GET /v1/models` 200 now (405 reported), 8 of owner's free ids gone in 24 h | `01-kilo-gateway.md` |
| 02 | AI Horde, OpenAI-compatible | verified | B `0000000000` (or no header) +E +F | `https://oai.aihorde.net/v1` | `koboldcpp/L3-8B-Stheno-v3.2-Q5_K_M` | listed (freellmapi keyless `0000000000`; 165 `aihorde/*` gateway rows mis-typed `chat`); **agrees** on class; stream works (freellmapi says no upstream streaming); tools/usage claims unprobed | `02-ai-horde-openai-compat.md` |
| 03 | AI Horde, native async | verified | B `apikey: 0000000000` | `https://aihorde.net/api/v2` | `koboldcpp/L3-8B-Stheno-v3.2` (job completed; DELETE answered on a finished job) | listed (freellmapi native `aihorde` provider); **agrees** | `03-ai-horde-native-api.md` |
| 04 | OVHcloud anonymous AI Endpoints | unverified | A +E | `https://oai.endpoints.kepler.ai.cloud.ovh.net/v1` | none (HTTP 429, `x-ratelimit-limit-year: 1`) | listed (freellmapi keyless, "even stricter in practice", tools probed OK 2026-06-10; models.dev keyed view); **class agrees, availability differs** (429 today) | `04-ovhcloud-anonymous-ai-endpoints.md` |
| 05 | LLM7 | unverified (policy) | A/B `unused` +E | `https://api.llm7.io/v1` | `codestral-latest`, `gpt-oss:20b` | listed (freellmapi: "anonymous works for basic models", 100 req/h token tier; dsh `api_key`); **agrees**; `gpt-oss:20b` missing from owner catalogue | `05-llm7.md` |
| 06 | OpenCode Zen | rejected | account+key; free tier OpenCode-client only | `https://opencode.ai/zen/v1` (also `https://opencode.ai/inference/openai/v1`) | none (429 `FreeUsageLimitError` on both paths) | listed (freellmapi: free rows disabled, 403 `FreeTierError`; models.dev/dsh keyed); **agrees** | `06-opencode-zen.md` |
| 08 | Owner-data cross-check | n/a | n/a | n/a | n/a | full table, per-provider agree/disagree | `08-owner-data-crosscheck.md` |

## URL corrections recorded
`https://ai horde.net/` (malformed) → `https://aihorde.net/`; `https://endpoints.ai.cloud.ovh.net/` → `https://www.ovhcloud.com/en/public-cloud/ai-endpoints/catalog/`; `https://opencode.ai/zen` → `https://opencode.ai/console/models`; `https://opencode.ai/docs/zen/` → `https://opencode.ai/docs/console/models/` (models.dev also records `https://opencode.ai/v2/docs/console/models/`, which redirects to the same page, and API base `https://opencode.ai/inference/openai/v1`); `https://oai.aihorde.net/v1` bare path is 404 (use `/v1/models`, `/v1/chat/completions`).

## NOT completed in step 1 (explicitly open)
- Reference-list candidates (tashfeenahmed/freellm, cheahjs/free-llm-api-resources, freellmapi.co, OmniRoute, 9router, models.dev, modelparams.dev) and the user's existing keyless entries `vireonix-free`, `jarvis-free`, `dg-ai-free`: **not screened** (parallel sub-agents were cancelled by the run limit before writing anything). All remain `unverified`.
- Not probed anywhere: tool calling, `response_format`, vision; AI Horde cancellation of a queued job; a second AI Horde model; OVH success path; LLM7 policy text; Kilo/Horde numeric limits beyond the documented ones.
- Installed omp is 19.1.0 while source audited is 19.2.1; no end-to-end omp run was done.
