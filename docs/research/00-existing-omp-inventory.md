# 00 — Existing OMPv1 inventory (providers, adapters, anonymous access)

Scope: what OMPv1 and the `omp-provider-capabilities` extension already support, **before** any anonymous-provider integration. Everything below was read from source at the pinned SHA; nothing here is taken from earlier research notes.

- Reference source: `~/repositories/omp-v19.2.1` = `can1357/oh-my-pi` tag `v19.2.1`, SHA `b55cd1bb664d8ab46ddc77f2a34eb47555dbf1ac` (latest upstream tag per `git ls-remote --tags`, 2026-11-28). All `packages/...` paths below are relative to that checkout.
- Installed runtime on this machine: `omp --version` → `omp/19.1.0` (older than the source reference; see "Open items").
- Extension repo: `~/repositories/omp-provider-capabilities/omp1` (remote `blyzer/omp-provider-capabilities`), working copy for this research: branch `research/anon-providers` (worktree `~/repositories/omp-anon-providers`), base `origin/main` `3f25c9a`.
- Inventory date: 2026-11-28.

## 1. Where things live (concern → path → symbols)

| Concern | Path | Symbols / facts |
|---|---|---|
| Provider ids (native chat providers) | `packages/catalog/src/compat/provider-ids.ts` (generated from `src/compat/rules/providers/*.kdl`) | `KnownProvider` union, **98 ids**, includes `kilo`, `opencode-zen`, `opencode-go`, `huggingface`, `ollama-cloud`, `openrouter`, `local`, `ollama`, `lm-studio`, `vllm`. **No** `ai-horde`, `llm7`, `ovhcloud` id. |
| Provider auth/registry | `packages/ai/src/registry/registry.ts`, `registry/build.ts`, `registry/types.ts`; rules in `packages/catalog/src/compat/rules/auth/<id>.kdl` (111 files) | `PROVIDER_REGISTRY`, `getProviderDefinition(id)`, `ProviderDefinition.allowsMissingApiKey` (set only for `apple`, `bedrock-mantle`, `local`, `web`). "Adding a provider = one new `auth/<id>.kdl`" (registry.ts doc comment). |
| Provider catalog rules | `packages/catalog/src/compat/rules/providers/<id>.kdl` (106 files); grammar in `compat/rules/README.md` | `provider "<id>" { default-model, env, discovery label=… allow-unauthenticated=#true, seed api=… base-url=…, thinking-*, models … }` |
| Descriptors / discovery wiring | `packages/catalog/src/provider-models/descriptors.ts`, `descriptor-types.ts:31,56`, `provider-models/openai-compat.ts` | `kiloModelManagerOptions` (`openai-compat.ts:4074`, base `https://api.kilo.ai/api/gateway`), `openCodeModelManagerOptions` (`OPENCODE_ZEN_BASE_PATH = https://opencode.ai/zen`, line 3337); `allowUnauthenticated` = model **listing** without key (`descriptor-types.ts:56`). |
| Generic OpenAI-compatible model listing | `packages/catalog/src/discovery/openai-compatible.ts:147` | `fetchOpenAICompatibleModels({api, provider, baseUrl, apiKey?, mapModel, fetch})` |
| Bundled catalog | `packages/catalog/src/models.json` (compact format: `{version,keys,booleanShapes,nodes,compat,providers}`), `models.ts:71,76` | `getBundledProviders()`, `getBundledModels(provider)`. Bundled rows: `kilo` 743, `opencode-zen` 139, `opencode-go` 59, `huggingface` 91, `openrouter` 612. **No** rows for AI Horde, LLM7, OVHcloud. |
| Model manager + cache | `packages/catalog/src/model-manager.ts:144`, `model-cache.ts` | `createModelManager`; discovery cached in SQLite `models.db` (default 24 h TTL for extension `fetchDynamicModels`, `docs/models.md`). |
| API (wire) ids | `packages/catalog/src/types.ts:10` `KnownApi`; `packages/ai/src/api-registry.ts` | `openai-completions`, `openai-responses`, `openrouter`, `openai-codex-responses`, `azure-openai-responses`, `anthropic-messages`, `bedrock-converse-stream`, `google-generative-ai`, `google-gemini-cli`, `google-vertex`, `kiro-api`, `ollama-chat`, `cursor-agent`, `factory-droid-agent`, `gitlab-duo-agent`, `devin-agent`, `antigravity-acp`, `apple-foundation-models`. `BUILTIN_API_IDS`, `isBuiltinApi`, `registerCustomApi`, `getCustomApi` (built-in names are reserved). |
| Request adapters | `packages/ai/src/stream.ts:541-562,1477,1651-1697` (dispatch), `providers/openai-completions.ts:2085` `streamOpenAICompletions`, `providers/openai-responses.ts:1642` `streamOpenAIResponses`, `providers/anthropic.ts:3966` `streamAnthropic`, `providers/register-builtins.ts` (lazy streams) | `stream()`, `streamSimple()`, `complete()`, `completeSimple()` |
| Custom-provider config (`models.yml`) | `packages/coding-agent/src/config/models-config.ts:122` `validateProviderConfiguration`; `config/model-registry.ts:500` `class ModelRegistry`; user doc `docs/models.md` | File: `~/.omp/agent/models.yml` (or `.yaml`; `PI_CODING_AGENT_DIR`, profiles under `~/.omp/profiles/<name>/agent/`). Provider fields: `baseUrl, apiKey, api, headers, authHeader, auth: apiKey\|none\|oauth, discovery{type,timeoutMs,injectV1,advertisedReasoning}, modelOverrides, models[], compat, disableStrictTools, transport: pi-native`. |
| Declarative model discovery | `model-registry.ts:2808-2830`, `config/model-provider-discovery.ts` (`kNoAuth = "N/A"`, 15 s bound for runtime fetches) | `discovery.type`: `ollama`, `llama.cpp`, `lm-studio`, `openai-models-list`, `proxy`, `litellm`, `openrouter`, `apple-foundation-models`. `openai-models-list` reads `{baseUrl}/v1/models` (no double `/v1`; `injectV1: false` to disable), maps `max_model_len`, `context_length`, `limits.*`, `max_output_tokens`, reasoning flags, modalities (`docs/models.md` "Generic OpenAI-compatible discovery"). Unknown reasoning is probed at first use and cached in `models.db` (30-day positive / 1-day negative TTL). |
| Auth resolver | `packages/coding-agent/src/config/model-registry.ts:4653-4778` (`#isKeylessProvider`, `getApiKey`, `getApiKeyForProvider`, `getApiKeyWithCredentialForProvider`, `resolver`), `packages/ai/src/auth-storage.ts:140` `AuthStorage` (`keys.keyless`, `keys.source`, `keys.setConfig`), `packages/ai/src/auth/*`, `ai/src/env-api-key.ts:53` `getEnvApiKey`, `ai/src/auth-retry.ts:193` `NO_AUTH_SENTINEL = "N/A"` | Resolution order (`docs/models.md` "Auth and API key resolution order"): CLI `--api-key` → `models.yml apiKey` → stored OAuth → login-sourced key → extension fallback → env var → other stored key. `apiKey` is first treated as an env-var name; if unset/empty the **literal string is used as the token**. |
| Request-header guard for keyless | `packages/ai/src/providers/openai-shared.ts:391-399`; `providers/anthropic-headers.ts:247`, `anthropic.ts:4341` | `if (apiKey !== NO_AUTH_SENTINEL) { headers.Authorization ??= "Bearer " + apiKey }` (paraphrased from `openai-shared.ts:397-399`) — i.e. a keyless provider sends **no** `Authorization` header at all. A model/provider `headers` entry still wins. |
| Missing-key failure | `packages/ai/src/stream.ts:959-966,1072` | `MissingApiKeyError` unless `getProviderDefinition(provider)?.allowsMissingApiKey` or the registry returned the sentinel. |
| Extension API | `packages/coding-agent/src/extensibility/extensions/types.ts:2332` `ExtensionAPI.registerProvider(name, ProviderConfig)`, `:2340` `unregisterProvider`, `:2358` `ProviderConfig`, `:2408` `ProviderModelConfig`; `extensions/loader.ts:475`, `runner.ts:999`; impl `model-registry.ts:4931` `#registerProvider`; docs `docs/extensions.md` "Provider registration" | `ProviderConfig`: `baseUrl, apiKey, api, streamSimple, headers, authHeader, models[], usage, oauth, fetchDynamicModels(apiKey), stream, generateImage, webSearch, discoverModels, rules`. Runtime registration with `models` **requires `apiKey` or `oauth`** (`models-config.ts:155-165`); there is **no `auth: "none"` field** on `ProviderConfig`. |
| Retry / fallback | `packages/ai/src/oneshot-retry.ts:156` `retryTransientCompletion`, `error/rate-limit.ts`, `error/retryable.ts`, `utils/openai-http.ts` (Retry-After), `docs/non-compaction-retry-policy.md` | `retry.enabled`, `retry.modelFallback`, `retry.fallbackChains` (explicit user chains only), `retry.fallbackRevertPolicy`. |

## 2. Providers already supported natively that matter here

| Provider | Native? | Anonymous inference natively? | Evidence |
|---|---|---|---|
| `kilo` | yes (`kilo.kdl`, `openai-compat.ts:4074`, 743 bundled rows) | **No.** Model *listing* is allowed without a key (`discovery … allow-unauthenticated=#true`), but the provider has no `allows-missing-api-key`, and its login is a device-auth flow (`packages/ai/src/registry/oauth/kilo.ts`, `https://api.kilo.ai/api/device-auth/codes`) | `compat/rules/providers/kilo.kdl:3-6`, `compat/rules/auth/kilo.kdl` |
| `opencode-zen` | yes (`opencode-zen.kdl`, base `https://opencode.ai/zen/v1`, 139 bundled rows) | **No.** Login is an API-key paste (`auth-url https://opencode.ai/auth`), env `OPENCODE_API_KEY` | `compat/rules/auth/opencode-zen.kdl`, `providers/opencode-zen.kdl:3-6` |
| `opencode-go`, `huggingface`, `ollama-cloud`, `openrouter`, `cline-pass`, `synthetic`, … | yes | No (API key / token / login) | `compat/rules/auth/*.kdl` |
| `local`, `ollama`, `lm-studio`, `vllm`, `llama.cpp`, `apple` | yes | Yes, but these are *local* keyless runtimes (`allow-unauthenticated #true`, `login … empty-fallback`) | `providers/{local,ollama,lm-studio,apple}.kdl`, `auth/{ollama,lm-studio,vllm,llama.cpp}.kdl` |
| AI Horde, LLM7, OVHcloud AI Endpoints | **no native id** | n/a | not in `provider-ids.ts`, `models.json`, or any KDL |

Providers with provider-level `allow-unauthenticated #true` (runtime manager works without a key): `apple, charm-hyper, commandcode, factory-droid, google-vertex, lm-studio, local, ollama, web, zenmux`. With discovery-level `allow-unauthenticated=#true`: `cline-pass, commandcode, deepinfra, kilo, litellm, novita, openrouter, umans, venice, vercel-ai-gateway, vllm, zenmux`. This flag governs **model discovery**, not whether chat inference is sent without a credential.

## 3. Generic adapters already available

- **OpenAI Chat Completions**: `api: openai-completions` → `streamOpenAICompletions` (also used for `openrouter`). Tunables via `compat.*` in `models.yml`/`ProviderModelConfig.compat` (`supportsStore`, `supportsDeveloperRole`, `maxTokensField`, `supportsUsageInStreaming`, `supportsToolChoice`, `extraBody`, reasoning/thinking formats, strict-tool flags — `docs/models.md` "Compatibility and routing fields").
- **OpenAI Responses**: `api: openai-responses` → `streamOpenAIResponses`.
- **Anthropic Messages**: `api: anthropic-messages` → `streamAnthropic` (`disableStrictTools` for lenient endpoints).
- Also built in: Google Generative AI, Bedrock Converse, Ollama chat, Vertex, plus judge/runner APIs (`typesafe`, `openai-images`, `openai-embeddings`, …).
- Custom transports only via `ExtensionAPI.registerProvider({ api: "<new>", streamSimple })` (`registerCustomApi`; built-in api names are reserved).

Consequence: any OpenAI-compatible anonymous endpoint (OVH, LLM7, Kilo free gateway, AI Horde's `oai.aihorde.net`) can already be reached by the existing `openai-completions` adapter; **no new adapter is needed** unless a provider's wire shape breaks it (to be decided per provider in the verification notes).

## 4. Is anonymous / sentinel-credential access already supported?

Yes, declaratively, in two forms (docs: `docs/models.md` lines 322-326, 764-783, 1287-1339):

1. **Completely unauthenticated** (class A): `providers.<id>.auth: none` + `api: openai-completions` (+ optional `discovery: {type: openai-models-list}`). `ModelRegistry` returns `kNoAuth` (`"N/A"`), the transport sends **no** `Authorization` header (`openai-shared.ts:397`), and `getAvailable()` treats the provider as available.
2. **Public sentinel credential** (class B): `providers.<id>.apiKey: "<documented public value>"` (a literal that is not an env-var name is used verbatim) with `authHeader: true` or the adapter default `Authorization: Bearer <value>`; or `headers:` for non-Bearer schemes.

Gaps found:

- **Extension `registerProvider` cannot express "no auth"**: `ProviderConfig` has no `auth` field and runtime validation demands `apiKey` or `oauth` when `models` are given (`models-config.ts:155-165`). An extension must therefore either (a) pass a documented public sentinel `apiKey`, or (b) write/merge `models.yml`, or (c) use a `fetchDynamicModels`-only registration with a sentinel key.
- **Built-in `kilo` / `opencode-zen` need a credential for chat** (see §2), even though listing is anonymous.
- **No opt-in/privacy tier**: a keyless provider is "available" as soon as it is configured. `findInitialModel` step 5 may pick "the first available model" (`docs/models.md` "Initial model selection priority"; the fallback pool first restricts to providers with concrete credentials *including keyless locals*). A remote community endpoint registered as `auth: none` therefore needs explicit opt-in handling (setting/flag) in the extension; OMP itself has no concept of "volunteer / weaker-privacy" providers.
- **No free→paid silent fallback in core**: model fallback happens only through user-written `retry.fallbackChains` (`retry.modelFallback` default `true`). Registration must never append free models to chains that end in paid ones (or vice versa) automatically.
- Runtime discovery timeouts: `discovery.timeoutMs` per provider (remote default 10 s); extension `fetchDynamicModels` is hard-capped at 15 s (`RUNTIME_DYNAMIC_MODEL_FETCH_TIMEOUT_MS`). Slow queued networks (AI Horde) can exceed both for *inference*; listing is fine.

## 5. `omp-provider-capabilities` (OMPv1 extension repo)

- Layout: `packages/{core,harness,anthropic,openai,xai,openrouter,qwen,together,mistral,cloudflare,claude-code,codex,copilot,kilo,kilo-code,google,google-adk,deepseek,devin,dsh,grok-build,junie,kimi,kimi-code,kiro,kiro-harness,meta,mistral-vibe,muse-code-harness,opencode-harness,antigravity}`, `tests/*.test.ts` (4 files), `scripts/install.sh`, `INSTALLATION.md`, `.omp-plugin/marketplace.json`. Extensions load as `.ts` directly via `package.json` → `omp.extensions` (e.g. `./src/index.ts`).
- API actually used: `pi.on(...)` (57 sites), `pi.registerTool(...)` (52), `pi.logger.*`. **`registerProvider` is never called anywhere**; `registerCommand` and `registerFlag` are not used either (`git grep` over `packages/`).
- Local type shim `packages/core/src/types/oh-my-pi.d.ts:180` declares `ExtensionAPI` with only `on, registerTool, registerCommand, appendEntry, setActiveTools, getAllTools, getActiveTools` — `registerProvider`/`unregisterProvider`/`ProviderConfig` are **missing** from the shim and would have to be added to use the real API.
- `packages/core/src/providers/capabilities.ts`: an internal `CapabilityRegistry` (`ProviderId` enum: anthropic, openai, gemini, groq, xai, openrouter, mistral, together, qwen, cloudflare, azure, bedrock, fireworks, cerebras, cohere, deepinfra). It describes batch/beta features and `authModes`; it does **not** feed OMP's model catalog and has no keyless/anonymous concept, no Kilo/Horde/LLM7/OVH/Zen entries.
- `packages/core/src/credentials/resolver.ts`: `CredentialResolver` (env var → `omp:stored:*` → OAuth) for the extension's batch/direct-HTTP features; no "no credential required" source.
- `packages/kilo/src/index.ts`: a stub extension (`KILO_PROVIDER_ID = "kilo"`, logs on `session_start`, exports `KiloAgentSDK`); it registers nothing, relies on OMP's native `kilo` catalog entry.
- `git grep -iE 'horde|llm7|ovh|opencode.ai/zen|0000000000|keyless|anonymous'` over `packages/ tests/ scripts/` → **no matches**.
- Install commands (from `INSTALLATION.md`/`scripts/install.sh`): `bash scripts/install.sh user` (symlinks into `~/.omp/agent/extensions/`), `omp plugin marketplace add blyzer/omp-provider-capabilities`, `omp plugin install <pkg>@omp-provider-capabilities`, `omp -e /path/to/packages/<pkg>/src/index.ts`, `omp /extensions` to list.

## 6. Existing user configuration that must be preserved (names only; no secrets read)

`~/.omp/agent/models.yml` (5,707 lines) already defines providers: `easycliproxy`, `dsh`, `omniroute` (`http://localhost:20128/v1`, `auth: none`, 19 models — an external gateway, out of scope), `vercel`, and five keyless hand-written entries, all `api: openai-completions`, `auth: none`:

| Existing id | baseUrl | models declared |
|---|---|---|
| `kilo-free` | `https://ai-gateway.kilo.ai/api/v1` | 16 |
| `ovh-free` | `https://oai.endpoints.kepler.ai.cloud.ovh.net/v1` | 12 |
| `vireonix-free` | `https://vireonix.ai/v1` | 1 (`auto`) |
| `jarvis-free` | `https://api.jarvisclaw.ai/v1` | 9 |
| `dg-ai-free` | `https://dg-ai.scriptsnsenses.workers.dev/v1` | 18 |

These are static `models:` lists (no `discovery`), i.e. they will go stale; their legitimacy/aliveness is verified in the per-provider notes. Any later registration must detect and reuse these ids/baseUrls instead of creating duplicates. `config.yml` has `retry.modelFallback: true` with `retry.fallbackChains` that already end in `kilo-free/...` for the haiku/composer chains (paid → free direction only). A user extension `~/.omp/agent/extensions/pi-omniroute-sync` exists (gateway sync; out of scope here).

## 7. Existing-versus-missing capability matrix (preliminary; refined in step 2)

| Capability | State | Mechanism / gap |
|---|---|---|
| Call an anonymous OpenAI-compatible endpoint | **Exists** | `models.yml` `auth: none` + `openai-completions` |
| Public sentinel credential (e.g. AI Horde `0000000000`) | **Exists** | `models.yml` `apiKey: "<literal>"` |
| Dynamic model listing for an anonymous endpoint | **Exists** | `discovery.type: openai-models-list` (+ `injectV1`, `timeoutMs`) |
| Same via extension | **Partial** | `registerProvider` + `fetchDynamicModels`; needs sentinel `apiKey` (no `auth:none`); typings absent in extension shim |
| Native anonymous Kilo chat | **Missing** natively | `kilo` requires login; workaround = separate `kilo-free` custom provider (already present) |
| Native anonymous OpenCode Zen | **Missing** natively | `opencode-zen` requires API key |
| Opt-in gate for volunteer/weaker-privacy providers | **Missing** | no OMP concept; extension setting + registration gate needed |
| Idempotent registration / no duplicate connections | **Missing** | must check existing `models.yml` providers by id and baseUrl |
| AI Horde async API (queue status, cancel, workers, kudos) | **Missing** | not an OpenAI wire; only the OpenAI-compatible façade is reachable today |
| Rate-limit / availability handling for IP-limited or queued endpoints | **Partial** | core retry + `Retry-After` handling; no per-provider anonymous-quota awareness |
| Free→paid fallback guard | **Exists by construction** | fallbacks only via explicit `retry.fallbackChains` |

## 8. Open items (carried to later steps)

1. Installed runtime is 19.1.0 while the audited source is 19.2.1; the `auth: none` + `openai-models-list` path must be exercised end-to-end on the installed binary (isolated `PI_CODING_AGENT_DIR`, empty cwd, trivial prompt) before relying on it.
2. Wire-shape deviations of each verified provider (usage, reasoning fields, tool calling) decide whether `compat.*` overrides suffice.

## 9. Reproduce this inventory

```sh
git -C ~/repositories/omp-v19.2.1 rev-parse HEAD            # b55cd1bb664d8ab46ddc77f2a34eb47555dbf1ac
rg -n 'allow-unauthenticated' ~/repositories/omp-v19.2.1/packages/catalog/src/compat/rules/providers
rg -n 'NO_AUTH_SENTINEL' ~/repositories/omp-v19.2.1/packages/ai/src/providers/openai-shared.ts
sed -n 155,165p ~/repositories/omp-v19.2.1/packages/coding-agent/src/config/models-config.ts
git -C ~/repositories/omp-anon-providers grep -niE 'registerProvider|horde|llm7|ovh|keyless' -- packages tests scripts
```
