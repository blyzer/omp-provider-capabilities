# 19 — Native-first cutover (OMPv1)

**Status:** Accepted for implementation  
**Date:** 2026-11-24 (America/Santo_Domingo)  
**Inputs:** ownership audit + SDK/naming audit of this repo vs `oh-my-pi` `main`; correction that **maker Advisor Tools ≠ OMPv1 Watchdog Advisor**

## Rule

Use **maker official SDKs / APIs** for external agentic control. Prefer **OMPv1 native** for everything OMP already owns as a product surface (Watchdog Advisor, `web_search`, auth, MCP host, ACP *agent* mode, catalog providers, Antigravity CLI, chat prompt-cache markers).

Do **not** conflate:

| Name | What it is | Owner |
|---|---|---|
| OMPv1 Watchdog Advisor | Session-level review agent (`packages/coding-agent/src/advisor/`) | **OMPv1 native** |
| Anthropic **Advisor Tool** (`advisor_20260301`) | Maker Messages **server tool** (executor↔advisor mid-turn on Anthropic) | **Extension** (`anthropic_advisor_call`) |

Maker advisor / server tools stay on the **extension surface**. Other maker capacities stay available to OMP when they are not already owned natively. **Case-by-case** — do not assume every “advisor”, “cache”, or “search” string is a duplicate.

## Case-by-case: server vs chat vs product

Decide per capability by *how the maker exposes it*, not by keyword:

| Kind | Examples | Default owner |
|---|---|---|
| **Async server lifecycle** (no per-turn chat response) | Message Batches, OpenAI Batches | Extension |
| **Maker server tool** (runs inside provider turn; needs beta headers / tool defs OMP chat cannot yet mutate) | Anthropic Advisor Tool, Tool Search, Programmatic Tool Calling; OpenAI `code_interpreter` / `file_search`; xAI `code_execution` / `x_search` | Extension (direct HTTP) |
| **Chat wire feature** already in OMP catalog/caps | Anthropic/OpenAI **prompt caching** markers, structured output | **OMPv1 native** (`PromptCacheCaps`, `ChatCaps`) — not a second extension tool |
| **OMP product duplicate** | Watchdog Advisor, browse `web_search`, bash/approvals, Antigravity CLI, catalog streaming | **OMPv1 native** — do not promote a second primary |

### Per-provider matrix (Anthropic was the example — same method for everyone)

#### Anthropic (`packages/anthropic`)

| Capability | Decision | Why |
|---|---|---|
| Message Batches | **Keep extension** | Async discounted lifecycle; no OMP batch owner |
| Advisor Tool (`advisor_20260301`) | **Keep extension** | Maker server tool ≠ Watchdog |
| Tool Search / Programmatic Tool Calling | **Keep extension** | Server tools (generally available; no beta header) |
| Prompt caching | **OMPv1 native** | Chat `cache_control` / `PromptCacheCaps` |
| Catalog Messages streaming | **OMPv1 native** | Already catalogued |
| Claude Code harness | **Keep** `claude-code` | External agent spawn |

#### OpenAI (`packages/openai`)

| Capability | Decision | Why |
|---|---|---|
| Batches API | **Keep extension** | Async lifecycle |
| `code_interpreter` / `file_search` | **Keep extension** | Hosted Responses tools (`openai_server_side_call`) |
| Hosted `image_generation` / remote `mcp` | **Keep extension** | Hosted Responses tools (`openai_server_side_call`) |
| Hosted `web_search` / `shell` | **Optional extension** | Prefer OMPv1 browse and bash; keep opt-in flags |
| Prompt caching / structured output | **OMPv1 native** | Chat pipeline caps |
| Codex harness | **Keep** `codex` | Maker SDK spawn |

#### xAI (`packages/xai`)

| Capability | Decision | Why |
|---|---|---|
| Batch API | **Keep extension** | Async discounted lifecycle |
| Code execution / `x_search` / collections search / `image_generation` / `mcp` | **Keep extension** | Maker built-ins (`xai_agentic_call`) |
| Hosted `web_search` | **Optional extension** | Prefer OMPv1 browse |
| Catalog streaming | **OMPv1 native** | Already catalogued |
| Grok Build harness | **Keep** `grok-build` | ACP spawn |

#### Mistral (`packages/mistral`)

| Capability | Decision | Why |
|---|---|---|
| Batch | **Keep extension** | Async lifecycle |
| `code_interpreter` / `image_generation` / `document_library` / `connector` | **Keep extension** | Conversations API tools (`mistral_agent_call`) |
| Hosted `web_search` | **Optional extension** | Prefer OMPv1 browse |
| Vibe harness (`vibe-acp`) | **Keep** `mistral-vibe` | Maker ACP agent ([docs](https://docs.mistral.ai/vibe/code/use-vibe-in-other-ides)); not the deprecated JetBrains Mistral Code plugin |

#### OpenRouter (`packages/openrouter`)

| Capability | Decision | Why |
|---|---|---|
| Batch | **Keep extension** | Upstream-dependent async |
| `advisor` / `subagent` / `fusion` / `web_fetch` / `image_generation` | **Keep extension** | `openrouter:*` server tools; its advisor is not the Watchdog |
| Hosted `shell` / `web_search` | **Optional extension** | Prefer OMPv1 bash + browse; keep opt-in flags |

#### Together / Qwen / Cloudflare

| Capability | Decision | Why |
|---|---|---|
| Batch (Together OpenAI-compat / Dashscope / CF queue) | **Keep extension** | Async server lifecycle only |
| Maker advisor-style server tools | **N/A in tree** | No unique server-tool surface packaged yet — do not invent |

#### Google / hollow plugins

| Capability | Decision | Why |
|---|---|---|
| Google ADK harness | **Keep** `google-adk` | Maker SDK |
| Antigravity CLI | **OMPv1 native** | Not this repo’s promoted plugin |
| Hollow `google` / `deepseek` / `meta` / `kimi` / `kiro` / `kilo` / `junie` / `devin` | **Stop promoting** | Catalog/streaming already native; no real maker control surface |

## Keep (unique extension value)

| Surface | Why |
|---|---|
| Batch APIs (8 providers) | No native OMP batch lifecycle |
| Anthropic Advisor Tool / Tool Search / Programmatic Tools (direct HTTP) | Maker server tools + beta headers until RFC B |
| OpenAI hosted `code_interpreter` / `file_search` | Not first-class OMP agent tools |
| xAI `code_execution` / `x_search` (and similar non-browse hosted tools) | Not covered by OMP `web_search` |
| Harness adapters on **correct** maker SDKs/ACP | External agent spawn ≠ OMP inference |
| `harness` + `core` libraries | Shared driver / batch / ACP **client** |

### Harness adapters to keep (after SDK corrections)

| Package | Correct maker surface |
|---|---|
| `claude-code` | `@anthropic-ai/claude-agent-sdk` ✓ |
| `codex` | `@openai/codex-sdk` ✓ (`Codex` / `Thread.runStreamed`) |
| `google-adk` | `@google/adk` ✓ (`LlmAgent` + `InMemoryRunner`) — **rescued** from misnamed `antigravity` |
| `copilot` | `@microsoft/copilot-sdk` ✓ (`CopilotClient` / `createSession`) |
| `muse-code-harness` | `@muse-code/sdk` ✓ (`MuseClient.spawn` / `session.run`) |
| `opencode-harness` | `@opencode/sdk` ✓ (`OpenCode.create` / `sessions.prompt`) |
| `grok-build`, `dsh`, `kimi-code`, `kiro-harness`, `kilo-code`, `mistral-vibe` | Maker ACP CLIs ✓ (`vibe-acp`) |
## Delete / stop promoting (OMP already owns or wrong surface)

| Item | Reason |
|---|---|
| Direct HTTP **web_search** as *primary* browse (OpenAI/xAI/OpenRouter/Mistral) | Prefer OMP `web_search` stack (optional maker path may remain) |
| OpenRouter shell as primary | OMP `bash` + approvals |
| `packages/antigravity` as promoted plugin | OMP `antigravity-cli.ts` + npm `omp-antigravity-cli`; ADK lives in `google-adk` |
| Hollow provider plugins: `google`, `deepseek`, `devin`, `meta`, `kimi`, `kiro`, `kilo`, `junie` | Catalog/streaming already native; no real maker control surface |
| MCP re-host in `core` as a plugin | OMP MCP manager owns host |
| Docs claiming sandboxes/A2A/Orchestrator in-tree | Not present; do not reintroduce |
| Replacing OMPv1 Watchdog with Anthropic Advisor Tool (or vice versa) | Different products — keep both |

## Naming

- Keep npm scope `@omp-provider-capabilities/*` for publish stability (already listed).
- Product positioning: **OMP External Agents** (maker SDKs + batch + maker server tools) — not a second provider catalog.
- Optional future rename `@omp-ext/*` only with an explicit migration; not required for 0.3.x.
- Avoid competing package ids with `omp-antigravity-cli` / `omp-acp`.

## Implementation waves

1. **Done:** stop promoting hollow + antigravity packages; document SDK corrections; soft-fix web_search wording/defaults.
2. **Done:** migrate `codex` → `@openai/codex-sdk`; rescue ADK as `google-adk` (antigravity shim since removed); align Copilot / Muse / OpenCode adapters to maker APIs.
3. **Done:** restore Anthropic Advisor Tool; separate Watchdog vs maker Advisor.
4. **Done (this change):** apply the same case-by-case method to **all** promoted providers — per-call maker tool flags (OpenAI/xAI/Mistral/OpenRouter), registry batch+feature truth, full per-provider matrix.
5. **Later:** deprecate/unpublish hollow npm packages; RFC B for native beta headers; AsyncJobManager for durable harness jobs; prefer official clients for batch HTTP where available; add Qwen/Cloudflare maker tools only when makers document a real unique surface.

## Non-goals

- Replacing OMP chat providers or `registerProvider` for catalogued models.
- Shipping Mastra/LangChain/Portkey-style orchestration.
- Local inference (Ollama is native).
- Treating maker server tools as duplicates of OMPv1 product features without a case-by-case check.

## Model and tool refresh (2026-12-24, OMPv1 19.8.14)

Default models follow the OMPv1 catalog (`@oh-my-pi/pi-catalog`), and retired ids are blocked by
`tests/model-defaults.test.ts`. Tool payloads follow the makers' current docs.

Batch: every package submits real batches in the maker's own format. Only Qwen shares OpenAI's protocol;
Together and Mistral reuse its file-based steps with other paths and fields, and xAI, OpenRouter, Anthropic
and Cloudflare have their own clients. All of them extend `BatchClient` in `core`, and
`tests/batch-providers.test.ts` runs each one through the extension tools against its documented wire
format. No live provider calls were made.
