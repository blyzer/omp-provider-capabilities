# OVHcloud AI Endpoints (anonymous tier) — verification note

**Decision: `unverified`** — the anonymous (no-key) tier is documented, `/models` lists 33 models, but **every anonymous chat probe on 2026-11-28 returned HTTP 429** with `x-ratelimit-limit-year: 1`, `ratelimit-remaining: 0` and `retry-after: 2921042` (≈33.8 days) on five different models/routes. No anonymous completion could be demonstrated, and the observed limit contradicts the documented "2 requests per minute". Not `rejected`: the tier exists officially; not `verified`: no successful inference.

## Verification date
Probes ran 2026-11-28T04:35:14Z UTC (plus two follow-up requests a few minutes later); curl 8.7.1. Evidence: `docs/research/evidence/ovhcloud-ai-endpoints/` (`probe.log.txt`, `models.ids.txt`, `models.meta.sample.json`).

## Canonical identity & authoritative URLs
- Operator: OVHcloud (Public Cloud, "AI Endpoints"). Catalogue `https://endpoints.ai.cloud.ovh.net/` → **301/302 → `https://www.ovhcloud.com/en/public-cloud/ai-endpoints/catalog/`** (authoritative; `/models` on the old host redirects to the same page).
- OpenAI-compatible API base: **`https://oai.endpoints.kepler.ai.cloud.ovh.net/v1`** (the bare `/v1` and `/docs` return 404; `/v1/models` and `/v1/chat/completions` respond). This host is the one already configured as `ovh-free`.
- Docs: `https://help.ovhcloud.com/csm/en-gb-public-cloud-ai-endpoints-getting-started?id=kb_article_view&sysparm_article=KB0065403` (200; the `support.us.ovhcloud.com` mirror was not usable). Product page `https://www.ovhcloud.com/en/public-cloud/ai-endpoints/`.

## Authentication class
**A (no header) + E (IP-based limit)** per the docs; with an invalid bearer the gateway answers **HTTP 403** `{"message":"Forbidden: authentication failed. Please generate a new one at https://kepler.ai.cloud.ovh.net/v1/oauth/ovh/authorize?iam_action=publicCloudProject:ai:endpoints/call"}` — i.e. a header, if sent, must be a real key; anonymous means *omit* the header (OMP `auth: none` does exactly that).

## Model listing
`GET https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/models` → 200, **33 entries**, fields `id, created, object, owned_by, pricing, context_length, max_completion_tokens` (no tools/reasoning/modality flags). Chat-capable (22): clef-flash, Qwen3.8-27B, gemma-4-26b-a4b, qwen3-vl-30b-a3b, Olala-v1.0-translate, Olala-v1.0-mini-7A1B, gpt-oss-20b, Olala-v1.0-summarise, qwen3.6-35b-a3b, Qwen3.6-27B, Qwen3Guard-Gen-8B, laguna-xs-2.1, Qwen3.5-397B-A17B, Meta-Llama-3_3-70B-Instruct, nemotron3-omni-30b, nemotron3-nano-30b, Qwen3Guard-Gen-0.6B, Mistral-Small-3.2-24B-Instruct-2506, Qwen3.5-9B, DeepSeek-V4.1-Flash-1017, Qwen2.5-VL-72B-Instruct, gpt-oss-120b. Non-chat (11): whisper-large-v3-turbo, whisper-large-v3, solaria-3, stable-diffusion-xl-base-v10, nvr-tts-en-us, nvr-tts-it-it, nvr-tts-es-es, nvr-tts-de-de, bge-multilingual-gemma2, bge-m3, Qwen3-Embedding-8B (speech, TTS, embeddings, image, other). Listing ≠ availability — see probes.

## Inference probe
```sh
curl -sS -X POST https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions -H 'Content-Type: application/json' \
  -d '{"model":"gpt-oss-20b","messages":[{"role":"user","content":"Reply with exactly: pong"}],"max_tokens":64,"temperature":0}'
```
Results (no Authorization header): `gpt-oss-20b`, `gemma-4-26b-a4b`, `Qwen3.8-27B`, `qwen3-vl-30b-a3b` (non-stream) and stream on `Olala-v1.0-mini-7A1B`, plus `POST /v1/completions` on `gpt-oss-20b` → **all HTTP 429** `{"message":"API rate limit exceeded","request_id":"…"}` in ~0.5 s; headers `ratelimit-limit: 1`, `ratelimit-remaining: 0`, `x-ratelimit-limit-year: 1`, `x-ratelimit-remaining-year: 0`, `retry-after: 2921042`, `ratelimit-reset: 2921042`. No successful completion; streaming, tools and structured output **not probed** (blocked). I did not retry or rotate anything to avoid defeating the limit.

## Third-party client policy
Docs quote (help.ovhcloud.com page above, 2026-11-28): "Model rate limit — When using AI Endpoints, the following rate limits apply : Anonymous : 2 requests per minute, per IP and per model. Authenticated with an API access key : 400 requests per minute, per PCI project and per model. If you exceed this limit, a 429 error code will be returned." No statement found about third-party clients/coding agents specifically (searched the getting-started page and the product page); anonymous access is presented as an official tier.

## Limits & quota scope
Documented: anonymous 2 req/min per IP per model; authenticated 400 req/min per project per model. **Observed: `x-ratelimit-limit-year: 1`, exhausted, reset in ≈33.8 days — contradicts the doc** (either the anonymous tier has been tightened to a yearly trial quota, or this IP's allowance was consumed earlier, e.g. by the already-configured `ovh-free` provider). Context/max output from listing: e.g. `Qwen3.8-27B` 262,144/262,144, `gpt-oss-20b` 131,072/65,536, `gemma-4-26b-a4b` 262,144/65,536, `qwen3-vl-30b-a3b` 32,768/16,384 (docs figures not cross-checked). Regional: EU-hosted per OVHcloud marketing (not verified here).

## Privacy & retention
Docs quote: "Indeed, we do not store user data, making it an ideal solution for developers who want to enhance their applications with AI capabilities while keeping data private and secure." (getting-started page). No separate statement for anonymous traffic found.

## Wire shape notes
OpenAI-style JSON; errors are `{"message","request_id"}` (not OpenAI `error{}` envelope); 429 carries IETF `ratelimit-*` plus `x-ratelimit-*-year` and `retry-after` seconds; the listing lacks capability flags, so OMP must probe or use bundled references for reasoning/tools.

## Decision & rationale
`unverified`: anonymous inference could not be shown to work; documentation and observed limits disagree. To upgrade to `verified` a later run must obtain one 200 completion without a key (e.g. from a clean IP or after reset) and re-read the limit headers. Until then do **not** present OVH as a dependable anonymous provider; if configured, treat 429 with a multi-week `Retry-After` as "anonymous quota exhausted", never as an invitation to fall back to a paid tier. Existing `ovh-free` entry (static 12-model list, now stale vs 33 listed) is unaffected by this note.

## Sources (accessed 2026-11-28)
https://endpoints.ai.cloud.ovh.net/ (→ ovhcloud.com catalogue) · https://help.ovhcloud.com/csm/en-gb-public-cloud-ai-endpoints-getting-started?id=kb_article_view&sysparm_article=KB0065403 · https://www.ovhcloud.com/en/public-cloud/ai-endpoints/ · `GET/POST https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/…`.
