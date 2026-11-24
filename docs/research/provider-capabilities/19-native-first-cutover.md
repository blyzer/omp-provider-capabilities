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

### Anthropic (worked example)

| Capability | Decision | Why |
|---|---|---|
| Message Batches | **Keep extension** | Async discounted lifecycle; no OMP batch owner |
| Advisor Tool (`advisor_20260301`) | **Keep extension** | Maker server tool ≠ Watchdog; needs beta + tool def |
| Tool Search | **Keep extension** | Server-side discovery; beta headers |
| Programmatic Tool Calling | **Keep extension** | Provider-defined execution; beta headers |
| Prompt caching | **OMPv1 native** | Ordinary chat `cache_control` / `PromptCacheCaps` — works inside the chat pipeline, not a standalone server job |
| Claude Code harness | **Keep extension** (`claude-code`) | External agent spawn |
| Catalog Messages streaming | **OMPv1 native** | Already catalogued |

### Other providers (same method)

| Capability | Decision | Why |
|---|---|---|
| OpenAI / xAI / OpenRouter / Qwen / Together / Mistral / Cloudflare **batch** | **Keep extension** | Async server APIs |
| OpenAI `code_interpreter` / `file_search` | **Keep extension** | Hosted server tools not first-class OMP agent tools |
| OpenAI / xAI / Mistral / OpenRouter **hosted web_search** | **Optional extension**; prefer OMP `web_search` for browse | Soft preference — keep as opt-in maker path, not primary |
| xAI `code_execution` / `x_search` | **Keep extension** | Not covered by OMP browse |
| OpenRouter shell | Prefer OMP `bash` | Soft preference |
| Prompt caching (OpenAI suffix / Anthropic markers) | **OMPv1 native** | Chat pipeline |
| Google ADK harness | **Keep** `google-adk` | Maker SDK; Antigravity CLI stays native |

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
| `grok-build`, `dsh`, `kimi-code`, `kiro-harness`, `kilo-code` | Maker ACP CLIs ✓ |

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
2. **Done:** migrate `codex` → `@openai/codex-sdk`; rescue ADK as `google-adk` (antigravity → deprecated shim); align Copilot / Muse / OpenCode adapters to maker APIs.
3. **Done (this change):** restore Anthropic Advisor Tool on the extension surface; separate Watchdog vs maker Advisor in ownership/cutover docs; document case-by-case server vs chat matrix (batch keep; prompt cache stay OMP-native).
4. **Later:** deprecate/unpublish hollow npm packages; RFC B for native beta headers; AsyncJobManager for durable harness jobs; prefer official clients for batch HTTP where available.

## Non-goals

- Replacing OMP chat providers or `registerProvider` for catalogued models.
- Shipping Mastra/LangChain/Portkey-style orchestration.
- Local inference (Ollama is native).
- Treating maker server tools as duplicates of OMPv1 product features without a case-by-case check.
