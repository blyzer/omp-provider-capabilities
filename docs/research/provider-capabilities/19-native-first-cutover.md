# 19 — Native-first cutover (OMPv1)

**Status:** Accepted for implementation  
**Date:** 2026-11-24 (America/Santo_Domingo)  
**Inputs:** ownership audit + SDK/naming audit of this repo vs `oh-my-pi` `main`

## Rule

Use **maker official SDKs / APIs** for external agentic control. Prefer **OMPv1 native** for everything OMP already owns. Never publish a second copy of Advisor, web_search, auth, MCP host, ACP *agent* mode, catalog providers, or Antigravity CLI.

## Keep (unique extension value)

| Surface | Why |
|---|---|
| Batch APIs (8 providers) | No native OMP batch lifecycle |
| Anthropic Tool Search / Programmatic Tools (direct HTTP) | Needs beta headers until RFC B |
| OpenAI hosted `code_interpreter` / `file_search` | Not first-class OMP agent tools |
| xAI `code_execution` (and similar non-search hosted tools) | Not covered by OMP `web_search` |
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
| `anthropic_advisor_call` | OMP Advisor/Watchdog is native |
| Direct HTTP **web_search** paths (OpenAI/xAI/OpenRouter/Mistral as primary) | OMP `web_search` stack |
| OpenRouter shell as primary | OMP `bash` + approvals |
| `packages/antigravity` as promoted plugin | OMP `antigravity-cli.ts` + npm `omp-antigravity-cli`; ADK lives in `google-adk` |
| Hollow provider plugins: `google`, `deepseek`, `devin`, `meta`, `kimi`, `kiro`, `kilo`, `junie` | Catalog/streaming already native; no real maker control surface |
| MCP re-host in `core` as a plugin | OMP MCP manager owns host |
| Docs claiming sandboxes/A2A/Orchestrator in-tree | Not present; do not reintroduce |

## Naming

- Keep npm scope `@omp-provider-capabilities/*` for publish stability (already listed).
- Product positioning: **OMP External Agents** (maker SDKs + batch) — not a second provider catalog.
- Optional future rename `@omp-ext/*` only with an explicit migration; not required for 0.3.x.
- Avoid competing package ids with `omp-antigravity-cli` / `omp-acp`.

## Implementation waves

1. **Done:** remove Advisor tool; stop promoting hollow + antigravity packages; document SDK corrections; soft-fix web_search wording/defaults.
2. **Done (this change):** migrate `codex` → `@openai/codex-sdk`; rescue ADK as `google-adk` (antigravity → deprecated shim); align Copilot / Muse / OpenCode adapters to maker APIs.
3. **Later:** deprecate/unpublish hollow npm packages; RFC B for native beta headers; AsyncJobManager for durable harness jobs; prefer official clients for batch HTTP where available.

## Non-goals

- Replacing OMP chat providers or `registerProvider` for catalogued models.
- Shipping Mastra/LangChain/Portkey-style orchestration.
- Local inference (Ollama is native).
