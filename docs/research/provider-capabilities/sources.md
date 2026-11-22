# Sources

## OMPv1 Source Paths

| Component | Path | Purpose |
|---|---|---|
| **Provider implementations** | `packages/ai/src/providers/` | 87 provider files |
| **Auth broker** | `packages/ai/src/auth-broker/` | OAuth, API key rotation, credential store |
| **OAuth registry** | `packages/ai/src/registry/oauth/` | OAuth flow management |
| **Model catalog** | `packages/catalog/` | Model discovery, pricing, capabilities |
| **Task/Subagent** | `packages/coding-agent/src/task/` | Task DAG, subagent spawning, worktree |
| **Async jobs** | `packages/coding-agent/src/async/` | Background job manager, durable execution |
| **Session** | `packages/coding-agent/src/session/` | Session persistence, recovery |
| **Extension API** | `packages/coding-agent/src/extensibility/` | Extension lifecycle, tools, commands |
| **RPC mode** | `packages/coding-agent/src/modes/rpc/` | JSONL stdio protocol |
| **ACP mode** | `packages/coding-agent/src/modes/acp/` | Agent Client Protocol |
| **MCP** | `packages/coding-agent/src/mcp/` | Model Context Protocol |
| **Advisor** | `packages/coding-agent/src/advisor/` | Advisor/Watchdog runtime |
| **OVNFS** | `packages/coding-agent/src/ovnfs/` | Copy-on-write filesystem |
| **Isolation** | `crates/natives/src/iso.rs` | Native isolation backends |
| **Worktree** | `packages/coding-agent/src/worktree/` | Git worktree isolation |
| **Secrets** | `packages/coding-agent/src/secrets/` | Credential vault, keychain |
| **Subprocess** | `packages/coding-agent/src/subprocess/` | Process management, pools |
| **JSON-RPC** | `packages/coding-agent/src/jsonrpc/` | JSON-RPC server/client |

## OMPv1 Documentation

| Document | Path | Purpose |
|---|---|---|
| **RPC protocol** | `docs/rpc.md` | JSONL stdio protocol specification |
| **Extensions** | `docs/extensions.md` | Extension API documentation |
| **Task tools** | `docs/tools/task.md` | Task and subagent tools |
| **Extension loading** | `docs/extension-loading.md` | How OMPv1 discovers and loads extensions |
| **Marketplace** | `docs/marketplace.md` | Plugin marketplace system |
| **Advisor Watchdog** | `docs/advisor-watchdog.md` | Advisor/Watchdog configuration |

## OMP2 Source Paths

| Component | Path | Purpose |
|---|---|---|
| **RPC protocol** | `crates/rpc/src/` | JSON-RPC implementation |
| **Provider pack** | `extensions/provider-pack/` | Python-based provider extensions |
| **Workflows** | `extensions/workflows/` | Python-based workflow extensions |
| **ADW** | `crates/adw/` | Agent-Driven Workflows |
| **Agent** | `crates/agent/` | Agent execution |
| **AI** | `crates/ai/` | AI provider infrastructure |
| **Catalog** | `crates/catalog/` | Model catalog |
| **Driver** | `crates/driver/` | Execution driver |
| **Verification** | `crates/verification/` | Verification infrastructure |

## Extension Source Paths

| Package | Path | Purpose |
|---|---|---|
| **core** | `packages/core/src/` | Shared infrastructure |
| **keychain** | `packages/keychain/src/` | macOS Keychain adapter |
| **anthropic** | `packages/anthropic/src/` | Anthropic batch + direct HTTP |
| **openai** | `packages/openai/src/` | OpenAI batch + server-side tools |
| **xai** | `packages/xai/src/` | xAI batch + agentic tools |
| **openrouter** | `packages/openrouter/src/` | OpenRouter batch + server tools |
| **qwen** | `packages/qwen/src/` | Qwen batch |
| **together** | `packages/together/src/` | Together batch |
| **mistral** | `packages/mistral/src/` | Mistral batch + agents |
| **cloudflare** | `packages/cloudflare/src/` | Cloudflare async batch |
| **harness** | `packages/harness/src/` | Multi-harness orchestration |
| **junie** | `packages/junie/src/` | JetBrains Junie provider |

## Official Documentation

| Provider | URL | Purpose |
|---|---|---|
| **Anthropic** | https://docs.anthropic.com/ | API reference, batch API |
| **OpenAI** | https://platform.openai.com/docs | API reference, batch API |
| **Google** | https://ai.google.dev/api | Gemini API reference |
| **xAI** | https://docs.x.ai/ | Grok API reference |
| **OpenRouter** | https://openrouter.ai/docs | API reference, batch API |
| **Cloudflare** | https://developers.cloudflare.com/workers-ai/ | Workers AI reference |
| **Mistral** | https://docs.mistral.ai/ | API reference, agents API |
| **Devin** | https://docs.devin.ai/ | Devin API reference |
| **Vercel AI SDK** | https://sdk.vercel.ai/docs | AI SDK reference |
| **A2A Spec** | https://agent-to-agent.io/ | Agent-to-Agent protocol |
| **MCP Spec** | https://modelcontextprotocol.io/ | Model Context Protocol |

## Confidence Levels

| Source Type | Confidence | Notes |
|---|---|---|
| **Source code** | High | Verified by reading actual files |
| **Official docs** | High | Current documentation |
| **Web research** | Medium | May be outdated |
| **Inferred** | Low | Based on patterns, not verified |
