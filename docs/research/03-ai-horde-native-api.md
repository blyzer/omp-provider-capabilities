# AI Horde — native asynchronous API (`aihorde.net/api/v2`) — verification note

**Decision: `verified`** (class **B**: `apikey: 0000000000`, modifiers **E/F**). It works anonymously; whether OMP needs it is a later design decision (see Decision).

## Verification date
Probes ran 2026-11-28 (UTC); curl 8.7.1. Evidence: `docs/research/evidence/ai-horde-native/probe.log.txt`, `status.models.text.top.json`.

## Canonical identity & authoritative URLs
Base `https://aihorde.net/api/v2` (docs/swagger `https://aihorde.net/api/`, 200). Brief's `https://ai horde.net/` is malformed → `https://aihorde.net/`. Server repo `https://github.com/Haidra-Org/AI-Horde` (200). `GET /api/v2/status/heartbeat` → 200 `{"message":"OK","version":"6.0.0","queue":0,"threads":25,"db_connection":true}`.

## Authentication class
**B**: header `apikey: 0000000000` (+ recommended `Client-Agent: <name>:<version>:<contact>`; we sent `omp-anon-research:0:research`). `GET /api/v2/find_user` with the sentinel → `{username:"Anonymous#0", kudos:-50.0, trusted:false, pseudonymous:false, worker_count:0, concurrency:500, id:0}` (HTTP 200): the anonymous account is a shared identity with negative kudos (lowest priority).

## Model listing / availability
`GET /api/v2/status/models?type=text` → 200, **25 text model entries**, each `{name, count (workers), queued, eta, jobs, performance, type}`; top by workers: `koboldcpp/L3-8B-Stheno-v3.2` (13), `koboldcpp/gemma-4-31B-it-heretic` (12), `Qwen/Qwen3.8-Flash-Next` (6), `aphrodite/TheDrummer/Skyfall-31B-v4.2` (6; queued 2,279, eta 26 s). Worker detail endpoint `GET /api/v2/workers?type=text` exists (not enumerated; counts only via the above). This is the **dynamic availability** signal that the OpenAI façade only summarises as `x_horde.workers/queued`.

## Inference probe (async lifecycle)
1. `POST /api/v2/generate/text/async` (`apikey: 0000000000`) body `{"prompt":"Reply with exactly: pong","params":{"max_length":16,"max_context_length":512,"temperature":0.1},"models":["koboldcpp/L3-8B-Stheno-v3.2"]}` → **HTTP 202** `{"id":"<uuid>","kudos":0.0}`.
2. `GET /api/v2/generate/text/status/{id}` (3 s later) → 200, `done:true`, `finished:1`, `generations[0].text` = `"\n\npong\n\nReply with exactly: PONG…"`, `worker_name`, `model`, `state:"ok"`, `wait_time:0`, `queue_position:0`, `kudos:3.0`, `is_possible:true`, `eligible_workers:5`, `eligible_worker_threads:11`, `might_stall:false`.
3. `DELETE /api/v2/generate/text/status/{id}` → HTTP 200 returning the finished generation. **Cancellation of an in-flight/queued job was NOT demonstrated** (the job had already completed); the endpoint exists and answered for a finished job; a repeat `GET` still returned the result. Streaming: native API has no SSE (poll-based); tool calling / structured output: no equivalent in the native text request (`not probed`).

## Third-party client policy
README (https://github.com/Haidra-Org/AI-Horde, 2026-11-28): "Use the API key `0000000000`. Lowest priority in the generation queues. No kudos tracking. No registration needed. Anonymous use may be restricted when the Horde is under high load." and "Anyone can use the AI Horde for free, even anonymously." Terms: "Service refers to the Website and the use of the REST API endpoints." No prohibition on third-party clients found; the `Client-Agent` header exists to identify them.

## Limits & quota scope
Anonymous: lowest priority; `concurrency: 500` reported for the anonymous account; kudos cost reported per job (`kudos: 3.0` for this tiny job). Queue state visible via `queue_position`, `wait_time`, `waiting/processing/finished`, `is_possible`, `might_stall`. Max context/length bounded per worker (`max_context_length`, `max_length` request params). Rate-limit numbers: unknown (not documented in sources consulted).

## Privacy & retention
Same as note 02: "Usage Data may include … IP address … and the prompts you used to generate images" (privacy doc); prompts are executed by independent volunteer workers ("Worker means the individual behind a node generating images or text"). Worker/trust controls exist in the request schema (`trusted_workers`, `slow_workers`, `workers`, `worker_blacklist`) per the Swagger; not exercised here. **Opt-in required.**

## Wire shape notes
Header `apikey` (not Bearer); JSON POST returns 202 with `id`; poll `status/{id}`; DELETE to cancel; model names are the `status/models` names (note one entry had a leading space: `" koboldcpp/gemma-4-31B-it-heretic"`, so trim/normalise); OpenAI façade ids carry a `-Q5_K_M`-style quant suffix and differ from native names.

## Decision & rationale
`verified` (anonymous async job completed). **Is the OpenAI-compatible adapter sufficient?** For plain chat: yes (note 02). Dedicated native-API code would only be justified for: live worker/queue discovery (partly in `x_horde` and in-band `: horde queue_position` SSE comments), explicit cancellation, kudos/community-quota display, and worker-dependent tool-calling checks — all optional. Decision on implementation belongs to step 2.

## Sources (accessed 2026-11-28)
https://aihorde.net/api/ · `GET /api/v2/status/heartbeat`, `/status/models?type=text`, `/find_user`, `POST /generate/text/async`, `GET|DELETE /generate/text/status/{id}` · https://github.com/Haidra-Org/AI-Horde · https://aihorde.net/api/v2/documents/privacy|terms.
