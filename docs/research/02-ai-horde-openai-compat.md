# AI Horde — OpenAI-compatible interface (`oai.aihorde.net`) — verification note

**Decision: `verified`** (class **B public anonymous sentinel**, also accepted with **no header**; modifiers **E/F**: IP/queue-priority limits, community-funded volunteer workers). Explicit opt-in required (weaker privacy).

## Verification date
Probes ran 2026-11-28T04:31:25Z UTC; client curl 8.7.1. Evidence: `docs/research/evidence/ai-horde-oai/` (`probe.log.txt`, `models.ids.txt`, `models.meta.sample.json`) and `docs/research/evidence/ai-horde-native/status.models.text.top.json`.

## Canonical identity & authoritative URLs
- Operator: AI Horde (Haidra). Site `https://aihorde.net/` (200). **Malformed URL in the brief `https://ai horde.net/` → authoritative `https://aihorde.net/`** (legacy alias `https://stablehorde.net/` also returns 200). Swagger/docs `https://aihorde.net/api/` (200). Source `https://github.com/Haidra-Org/AI-Horde` (200).
- OpenAI-compatible base: **`https://oai.aihorde.net/v1`** (the bare `/v1` path returns 404; `/v1/models` and `/v1/chat/completions` work). Model listing: `GET https://oai.aihorde.net/v1/models` (200, 12 models on 2026-11-28).
- Terms/privacy: `https://aihorde.net/terms` and `/privacy` redirect (301) to trailing-slash pages; the texts are served as JSON by `https://aihorde.net/api/v2/documents/{terms,privacy}`. The repository hosting the OpenAI-compat proxy implementation was **not identified** in this step (unverified).

## Authentication class
**B**: documented public credential `0000000000` ("Use the API key `0000000000`. Lowest priority in the generation queues. No kudos tracking. No registration needed." — AI-Horde README, "Anonymous Usage"). Probes (non-stream, `koboldcpp/L3-8B-Stheno-v3.2-Q5_K_M`, `Reply with exactly: pong`, `max_tokens` 32):
- `Authorization: Bearer 0000000000` → HTTP 200, `pong`, 17.4 s (queue + worker).
- **no Authorization header** → HTTP 200, `pong`, 2.35 s (the façade treats a missing key as anonymous).
- `Authorization: Bearer notakey123` → **HTTP 401** `{"error":{"message":"No user matching sent API Key. Have you remembered to register at https://stablehorde.net/register ?","type":"authentication_error","code":"InvalidAPIKey","metadata":{"rc":"InvalidAPIKey","retry_after":1}}}` — a wrong key is rejected, so a sentinel must be exactly the documented one.

## Model listing
`GET /v1/models` → 200, **12 models**; fields `id, object, created, owned_by:"aihorde", context_length, architecture{modality,input_modalities,output_modalities}, top_provider{context_length,…}, supported_parameters, x_horde{workers,queued}`. Ids are `<backend>/<model>` (e.g. `koboldcpp/L3-8B-Stheno-v3.2-Q5_K_M`, `Qwen/Qwen3.8-Flash-Next`, `koboldcpp/G4-MeroMero-26B-A4B-it-uncensored-heretic`); context lengths 1,536–262,144 per model. `supported_parameters` advertise `max_tokens, temperature, top_p, stop, seed, presence_penalty, reasoning_effort, tools, parallel_tool_calls, response_format` (advertised only; **not probed**). Listing ≠ availability: `x_horde.workers` (1–3 here) and `queued` are the live availability signals; the native `/api/v2/status/models?type=text` lists 25 text models with `count`, `queued`, `eta`.

## Inference probe
```sh
curl -sS -X POST https://oai.aihorde.net/v1/chat/completions -H 'Content-Type: application/json' -H 'Authorization: Bearer 0000000000' \
  -d '{"model":"koboldcpp/L3-8B-Stheno-v3.2-Q5_K_M","messages":[{"role":"user","content":"Reply with exactly: pong"}],"max_tokens":32,"temperature":0}'
```
Non-stream → 200 `pong`, `finish_reason: stop`. Stream (`stream:true`, sentinel) → 200 in 8.2 s; the SSE begins with a comment line `: horde queue_position=0 wait_time=0` then `chat.completion.chunk` events (queue telemetry is delivered **in-band as SSE comments**). A second model (`Qwen/Qwen3.8-Flash-Next`) was **not completed** within this run's budget (not probed). Tool calling / `response_format`: not probed.

## Third-party client policy
README quote: "Anyone can use the AI Horde for free, even anonymously." (https://github.com/Haidra-Org/AI-Horde, quoted 2026-11-28) and "Anonymous use may be restricted when the Horde is under high load." Terms define "Service" as "the Website and the use of the REST API endpoints" (https://aihorde.net/api/v2/documents/terms). Third-party clients are the design intent of the API (`Client-Agent` header convention). No clause found prohibiting anonymous automated clients; usage must respect the terms (e.g. no illegal content).

## Limits & quota scope
Documented: anonymous = lowest queue priority, no kudos tracking, may be restricted under high load. Observed (native `find_user`, see note 03): anonymous user `Anonymous#0`, `kudos: -50`, `concurrency: 500`. Queue behaviour: waits 2–17 s observed for 8B models with 1–3 workers; requests may expire un-served. Context windows per model from listing; max output = request-bound (`max_tokens`), worker caps apply. No documented numeric rate limit (unknown).

## Privacy & retention
Privacy policy (https://aihorde.net/api/v2/documents/privacy): "Our Service does not require any personal data to use it. You are welcome to use it completely anonymously." and "Usage Data may include information such as Your Device's Internet Protocol address (e.g. IP address) and the prompts you used to generate images." Prompts are processed by **independent volunteer workers** (Terms: "Worker means the individual behind a node generating images or text"); the horde operator states it collects IP and prompts as usage data. Treat every prompt as visible to third parties ⇒ **never send private code/confidential text; explicit opt-in warranted**.

## Wire shape notes
OpenAI chat completions; ids carry backend prefix; auth failure body is OpenAI-style `error` with `metadata.retry_after`; stream includes `: horde queue_position=… wait_time=…` comment lines (must be ignored by SSE parsers — comments start with `:`); non-stream `finish_reason` OK; `usage` presence not checked in this note.

## Decision & rationale
`verified` for text chat with the public sentinel (or no header): real 200 completions on 2026-11-28 with the exact documented credential; a wrong key is refused. The plain `openai-completions` adapter can talk to it. Gaps vs native API: no queue-position/cancel/worker/kudos endpoints on this façade except the in-band SSE comment. Risks: volunteer privacy, long/uncertain latency, anonymous deprioritisation, model roster churn (workers come and go).

## Sources (accessed 2026-11-28)
https://aihorde.net/ · https://aihorde.net/api/ · https://github.com/Haidra-Org/AI-Horde (README "Anonymous Usage") · https://aihorde.net/api/v2/documents/privacy · https://aihorde.net/api/v2/documents/terms · `GET https://oai.aihorde.net/v1/models`, `POST /v1/chat/completions`.
