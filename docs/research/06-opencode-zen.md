# OpenCode Zen (OpenCode Console) — verification note

**Decision: `rejected`** — the historically free Zen models are no longer usable from third-party clients: anonymous requests are refused with `FreeUsageLimitError`, and the official docs say "Free-tier chat models require OpenCode; use paid models or Go from other clients."

## Verification date
Probes ran 2026-11-28T04:37:35Z UTC; curl 8.7.1. Evidence: `docs/research/evidence/opencode-zen/` (`probe.log.txt`, `models.ids.txt`).

## Canonical identity & authoritative URLs
Operator: Anomaly (OpenCode). `https://opencode.ai/zen` → **redirects (1) to `https://opencode.ai/console/models`**; docs `https://opencode.ai/docs/zen/` → **redirects to `https://opencode.ai/docs/console/models/`** (the product was renamed "OpenCode Console"; Zen API base remains `https://opencode.ai/zen/v1`). Authoritative replacements: console `https://opencode.ai/console/models`, docs `https://opencode.ai/docs/console/models/`.

## Authentication class
Excluded class: **account + billing/API key** ("Sign in to the console, add your billing details and credits, and copy your API key."). The only keyless route (free models) is restricted to the OpenCode client.

## Model listing
`GET https://opencode.ai/zen/v1/models` → 200, **110 models**, fields `id, object, created, owned_by, name, type, description, family, open_weights, knowledge, release_date, last_updated, modalities, capabilities, limit, cost, api, recommended_api`. Ten ids carry `-free`: `mimo-v2.6-flash-free, deepseek-v4.1-flash-free, iceman-free, beam-free, flint-40b-free, nemotron-3.5-super-vl-free, jev-1.13-free, nemotron-3.5-lightning-free, hy4-flash-free, seaglass-alpha-free`. Listing ≠ availability.

## Inference probe
```sh
curl -sS -X POST https://opencode.ai/zen/v1/chat/completions -H 'Content-Type: application/json' \
  -d '{"model":"mimo-v2.6-flash-free","messages":[{"role":"user","content":"Reply with exactly: pong"}],"max_tokens":32,"temperature":0}'
```
No header and `Authorization: Bearer public` → both **HTTP 429** `{"type":"error","error":{"type":"FreeUsageLimitError","message":"Free usage limit reached. Free models work in OpenCode (https://opencode.ai); subscribe to OpenCode Go to keep going: https://opencode.ai/go"}}` in ~0.15 s. No completion obtained; streaming/tools not probed.

## Third-party client policy
Docs (https://opencode.ai/docs/console/models/, 2026-11-28): "Free-tier chat models require OpenCode; use paid models or Go from other clients." and the API error text: "Free models work in OpenCode (https://opencode.ai)". Third-party clients are therefore **not authorized** for the free tier.

## Limits / privacy / wire
Free-tier limit is enforced per client class, not a numeric quota (unknown). Privacy: the console advertises "Data controls — Choose which regions your requests run in and whether any model can train on your data" (paid accounts). Error envelope: `{"type":"error","error":{"type","message"}}`. No wire analysis needed.

## Decision & rationale
`rejected`: no anonymous third-party inference; every other Zen model needs an API key with billing. Not usable under the brief's constraints (and must never be used by spoofing the OpenCode client). OMP's native `opencode-zen` provider remains key-based.

## Sources (accessed 2026-11-28)
https://opencode.ai/zen (→ /console/models) · https://opencode.ai/docs/zen/ (→ /docs/console/models/) · `GET/POST https://opencode.ai/zen/v1/…`.
