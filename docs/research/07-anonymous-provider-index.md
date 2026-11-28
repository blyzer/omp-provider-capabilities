# Anonymous-provider verification index (step 1)

Date: 2026-11-28. Working copy: branch `research/anon-providers`. Classification per the brief; `verified` requires a real anonymous chat completion **and** no restrictive terms.

| # | Provider | Decision | Class | Base URL | Proven models | Note |
|---|---|---|---|---|---|---|
| 00 | OMPv1 + omp-provider-capabilities inventory | n/a | n/a | n/a | n/a | `00-existing-omp-inventory.md` |
| 01 | Kilo Gateway | verified | A (+B `anonymous`) +E +G | `https://api.kilo.ai/api/gateway` (alias `https://ai-gateway.kilo.ai/api/v1`) | `kilo-auto/free` (served `baidu/ernie-5.5-flash-preview:free`), `liquid/lfm-3-1.7b:free`, `nvidia/nemotron-3.5-lightning:free` | `01-kilo-gateway.md` |
| 02 | AI Horde, OpenAI-compatible | verified | B `0000000000` (or no header) +E +F | `https://oai.aihorde.net/v1` | `koboldcpp/L3-8B-Stheno-v3.2-Q5_K_M` | `02-ai-horde-openai-compat.md` |
| 03 | AI Horde, native async | verified | B `apikey: 0000000000` | `https://aihorde.net/api/v2` | `koboldcpp/L3-8B-Stheno-v3.2` (job completed; DELETE answered on a finished job) | `03-ai-horde-native-api.md` |
| 04 | OVHcloud anonymous AI Endpoints | unverified | A +E | `https://oai.endpoints.kepler.ai.cloud.ovh.net/v1` | none (HTTP 429, `x-ratelimit-limit-year: 1`) | `04-ovhcloud-anonymous-ai-endpoints.md` |
| 05 | LLM7 | unverified (policy) | A/B `unused` +E | `https://api.llm7.io/v1` | `codestral-latest`, `gpt-oss:20b` | `05-llm7.md` |
| 06 | OpenCode Zen | rejected | account+key; free tier OpenCode-client only | `https://opencode.ai/zen/v1` | none (429 `FreeUsageLimitError`) | `06-opencode-zen.md` |

## URL corrections recorded
`https://ai horde.net/` (malformed) → `https://aihorde.net/`; `https://endpoints.ai.cloud.ovh.net/` → `https://www.ovhcloud.com/en/public-cloud/ai-endpoints/catalog/`; `https://opencode.ai/zen` → `https://opencode.ai/console/models`; `https://opencode.ai/docs/zen/` → `https://opencode.ai/docs/console/models/`; `https://oai.aihorde.net/v1` bare path is 404 (use `/v1/models`, `/v1/chat/completions`).

## NOT completed in step 1 (explicitly open)
- Reference-list candidates (tashfeenahmed/freellm, cheahjs/free-llm-api-resources, freellmapi.co, OmniRoute, 9router, models.dev, modelparams.dev) and the user's existing keyless entries `vireonix-free`, `jarvis-free`, `dg-ai-free`: **not screened** (parallel sub-agents were cancelled by the run limit before writing anything). All remain `unverified`.
- Not probed anywhere: tool calling, `response_format`, vision; AI Horde cancellation of a queued job; a second AI Horde model; OVH success path; LLM7 policy text; Kilo/Horde numeric limits beyond the documented ones.
- Installed omp is 19.1.0 while source audited is 19.2.1; no end-to-end omp run was done.
