# Kilo Gateway — verification note

**Decision: `verified`** (anonymous class A/B + E + G-modifier; opt-in warranted). Free models answered real chat completions with no credential at all and with the documented placeholder `Bearer anonymous`; paid models are refused with HTTP 401 (no silent paid fallback).

## Verification date
Decisive probes: 2026-11-28T04:30:20Z UTC (run header: `# run 2026-11-28T04:30:20Z; curl curl 8.7.1 (x86_64-apple-darwin26.0) libcurl/8.7.1 (SecureTransport) LibreSSL/3.3.6 zlib/1.2.12 nghttp2/1.69.0`). Client: curl 8.7.1. Evidence: `docs/research/evidence/kilo-gateway/` (`probe.log.txt`, `models.ids.txt`, `models.free.json`).

## Canonical identity & authoritative URLs
- Operator: Kilo Code (Kilo Gateway). Docs: https://kilo.ai/docs/gateway/models-and-providers (HTTP 200, no redirect). Terms: https://kilo.ai/terms (200). Privacy: https://kilo.ai/privacy (200).
- API bases (both `GET /models` → 200, identical 623,580-byte body on 2026-11-28; both accept the same `POST /chat/completions`): `https://api.kilo.ai/api/gateway` (the base OMPv1's native `kilo` provider uses, `openai-compat.ts:4074`) and `https://ai-gateway.kilo.ai/api/v1` (used by the existing `kilo-free` custom provider). They are aliases; **canonical = `https://api.kilo.ai/api/gateway`** (the one Kilo's own client and OMP's native provider use); `ai-gateway.kilo.ai/api/v1` is the OpenRouter-style alias.
- Listing: `GET {base}/models`.

## Authentication class
Primary **A (completely unauthenticated)** for free models; **B** also works (`Authorization: Bearer anonymous` was accepted identically). Modifiers: **E** (IP rate limit), **G** (free/stealth/promotional models rotate server-side), and the docs state data-use caveats (see Privacy).
- No header, `kilo-auto/free`: HTTP 200, `content: "pong"`, `finish_reason: stop`.
- `Bearer anonymous`, `kilo-auto/free`: HTTP 200, identical.
- No header, paid model `anthropic/claude-opus-5`: **HTTP 401** `{"error":{"code":"PAID_MODEL_AUTH_REQUIRED","message":"You need to sign in to use this model."},"error_type":"paid_model_auth_required"}`.
- A wrong header was not probed (the endpoint ignores/accepts placeholder; not needed for the decision).

## Model listing
`GET https://api.kilo.ai/api/gateway/models` → 200, **464 models** (OpenRouter-style schema). Fields: `id, name, created, description, architecture{input_modalities,output_modalities}, top_provider{context_length,max_completion_tokens,is_moderated}, pricing, context_length, supported_parameters, opencode, inference_provider_ids, preferredIndex, isFree, mayTrainOnYourPrompts, autoRouting`. **16 rows have zero prompt+completion price; 12 carry `isFree: true`** — `kilo-auto/free, baidu/ernie-5.5-flash-preview:free, liquid/lfm-3-1.7b:free, particle-ai/particle-1:free, recursive/flint-v1.0:free, nvidia/nemotron-3.5-super-vl:free, nvidia/nemotron-3.5-lightning:free, nvidia/nemotron-3-ultra-550b-a55b:free, nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free, openrouter/free, reflection/beam-free, stealth/glyph-cluster` (full detail incl. context/max-output/`mayTrainOnYourPrompts`: `models.free.json`). Context/max-out examples: `kilo-auto/free` 256,000 / 32,768; `liquid/lfm-3-1.7b:free` 262,144 / 8,192; `nvidia/nemotron-3.5-lightning:free` 1,000,000 / 65,536. Listing ≠ availability: `google/lyria-3-*` have price 0 but `isFree:false`; availability was established by inference below. Free-set membership rotates ("the mapping updates server-side", docs) → discover dynamically.

## Inference probe (minimal)
Prompt `Reply with exactly: pong`, `max_tokens` 32, `temperature` 0. Exact commands in `probe.log.txt`; shape:
```sh
curl -sS -m 70 -X POST https://api.kilo.ai/api/gateway/chat/completions -H 'Content-Type: application/json' \
  -d '{"model":"kilo-auto/free","messages":[{"role":"user","content":"Reply with exactly: pong"}],"max_tokens":32,"temperature":0}'
```
Results (all HTTP 200 unless noted): `kilo-auto/free` no-header 1.67 s → `pong`, usage 30/27/57, `cost:0`, served by `baidu/ernie-5.5-flash-preview:free` (auto-routed — the served model differs from the requested id); same with `Bearer anonymous` 1.33 s; `liquid/lfm-3-1.7b:free` via the alias base 0.73 s → 200, `finish_reason: length` (reasoning/preamble consumed the 32-token cap); `nvidia/nemotron-3.5-lightning:free` 0.93 s → 200 but empty `content` with a `reasoning` field and `finish_reason: length` (reasoning model needs a larger `max_tokens`); streaming `kilo-auto/free` → 200 SSE `chat.completion.chunk` events. Tool calling / `response_format`: `not probed` (listing advertises `tools`, `tool_choice`, `reasoning`, `include_reasoning` per model).

## Third-party client policy
Docs (https://kilo.ai/docs/gateway/models-and-providers, quoted 2026-11-28): "Free models are available to both authenticated and anonymous users." and "Anonymous users are rate-limited to 200 requests per hour per IP address." Terms (https://kilo.ai/terms): "The Services include an API and associated provider endpoints offered by Kilo to enable programmatic access to the Services (“Kilo Gateway API”)." No sentence found forbidding anonymous use from third-party clients; the terms also do not explicitly bless it. Status: **permitted by documentation for anonymous free models; not otherwise contractually addressed**.

## Limits & quota scope
- Documented (observed: no rate-limit headers were returned on the probes): anonymous **200 requests/hour per IP**. Quota scope: per source IP.
- Context/max output: from listing (above); `max_tokens` caps differ per model; docs list no separate caps.
- Queue behaviour: none observed (sub-2 s responses). Regional restrictions: none stated.
- Parameters: `reasoning`/`include_reasoning` on reasoning models; `tools`, `tool_choice`, `seed`, `top_p`, `response_format` on subsets (per-model `supported_parameters`).

## Privacy & retention
Listing flag `mayTrainOnYourPrompts: true` on 12 of the 12 `isFree` rows (per-row values in `models.free.json`). Docs quote: "For NVIDIA free endpoints (Super/Ultra/etc): Trial use only - do not submit personal or confidential data. Your use is logged for security purposes and to improve NVIDIA products and services. The logged session data for improvement purposes is not linked to your identity or any persistent identifier." The auto model `kilo-auto/free` may route to those endpoints (docs: "it may route to NVIDIA's free endpoints"). **Weaker privacy ⇒ explicit opt-in required; never send private code.**

## Wire shape notes
OpenAI Chat Completions; responses carry `provider`, `usage.cost`, `usage.is_byok`; reasoning models put text in `message.reasoning` (not `reasoning_content`) and may return empty `content` under a small cap; `kilo-auto/*` ids return a different served `model`; error body `{"error":{"code","message"},"error_type"}`; paid ids → 401. No `Authorization` needed for free ids.

## Decision & rationale
`verified`: real 200 completions on free models without any credential on 2026-11-28, documented anonymous access (200 req/h/IP), paid models cleanly refused. Risks: free roster/limits are promotional and rotate; prompts may be logged/trained on (opt-in, no confidential data); OMP's native `kilo` provider requires login for chat (device-auth), so anonymous use must go through a keyless custom provider (already present as `kilo-free`, static list).

## Sources (accessed 2026-11-28)
https://kilo.ai/docs/gateway/models-and-providers · https://kilo.ai/terms · https://kilo.ai/privacy · `GET https://api.kilo.ai/api/gateway/models` · `GET https://ai-gateway.kilo.ai/api/v1/models` · `~/repositories/omp-v19.2.1/packages/catalog/src/provider-models/openai-compat.ts:4074`.
