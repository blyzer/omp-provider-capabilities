# OMPv1 Capability Audit

## Native Provider Infrastructure

OMPv1 (`~/repositories/omp`) provides extensive native provider infrastructure. The extension should **not** duplicate these capabilities.

### Catalog System (107 providers, 111 auth rules, 19 classes, 23 taxonomy entries)

Location: `packages/catalog/src/compat/rules/`

The catalog system is the authoritative source of provider definitions, authentication rules, model classes, and taxonomy. Every provider listed here is natively supported by OMPv1.

| Component | Count | Location |
|---|---|---|
| **Provider definitions** | 107 | `providers/*.kdl` |
| **Authentication rules** | 111 | `auth/*.kdl` |
| **Model classes** | 19 | `classes/*.kdl` |
| **Taxonomy entries** | 23 | `taxonomy/*.kdl` |

### AI Provider Implementations (87 files)

Location: `packages/ai/src/providers/`

| Provider | Files | Key Features |
|---|---|---|
| **Anthropic** | 15 files | Full Messages API, streaming, tool use, thinking, images, compaction, user profiles |
| **OpenAI** | 22 files | Responses API, Completions API, Codex integration, structured output |
| **Google** | 6 files | Gemini API, Vertex AI, OAuth, Gemini CLI harness |
| **xAI** | `xai-base-url.ts` | Grok API via OpenAI-compatible endpoint |
| **Amazon Bedrock** | 7 files | Full Bedrock support, Anthropic on Bedrock, AWS SigV4 auth |
| **Azure** | `azure-openai-responses.ts` | Azure OpenAI Responses API |
| **OpenRouter** | `openrouter-generation.ts` | Model aggregation via OpenRouter |
| **Kimi** | `kimi.ts` | Moonshot Kimi API |
| **Cursor** | `cursor.ts`, `cursor-pi-args.ts` | Cursor provider integration |
| **Devin** | `devin.ts` | Devin AI inference provider |
| **Factory Droid** | `factory-droid.ts` | Factory Droid agent harness |
| **Antigravity CLI** | `antigravity-cli.ts` | Google's Antigravity coding agent |
| **Kiro** | `kiro/stream.ts` | Kiro streaming provider |
| **GitLab** | `gitlab-duo.ts`, `gitlab-duo-workflow.ts` | GitLab Duo integration |
| **GitHub Copilot** | `github-copilot-headers.ts` | GitHub Copilot headers |
| **Apple** | `apple-foundation-models.ts` | Apple Foundation Models |
| **Ollama** | `ollama.ts` | Local Ollama support |
| **PI Native** | `pi-native-client.ts`, `pi-native-server.ts` | OMP/Pi native protocol |

### Providers Previously Claimed as "Missing" — ALL Present in OMPv1

The following providers were incorrectly listed as "not in OMPv1" in earlier research. They are all present in the catalog:

| Provider | Catalog Provider | Auth Rule | Model Class | AI Provider |
|---|---|---|---|---|
| **Meta/Muse** | `meta.kdl`, `muse-code.kdl` | `meta.kdl` | `meta.kdl` | Via catalog |
| **Qwen** | `qwen-portal.kdl` | `alibaba-coding-plan.kdl` | `qwen.kdl` | Via catalog |
| **Mistral** | `mistral.kdl` | `mistral.kdl` | `mistral.kdl` | Via catalog |
| **Cohere** | Via OpenRouter | — | `cohere.kdl` | Via OpenRouter |
| **MiniMax** | `minimax.kdl`, `minimax-code.kdl` | — | `minimax.kdl` | Via catalog |
| **Moonshot/Kimi** | `moonshot.kdl` | `kimi-code.kdl` | `kimi.kdl` | `kimi.ts` |
| **Xiaomi/MiMo** | `xiaomi.kdl` | `xiaomi-token-plan-*.kdl` | `mimo.kdl` | Via catalog |
| **DeepSeek** | `deepseek.kdl` | `deepseek.kdl` | `deepseek.kdl` | Via catalog |
| **Groq** | `groq.kdl` | `groq.kdl` | — | Via catalog |
| **HuggingFace** | `huggingface.kdl` | `huggingface.kdl` | — | Via catalog |
| **NVIDIA** | `nvidia.kdl` | — | — | Via catalog |
| **Fireworks AI** | `fireworks.kdl` | `fireworks.kdl` | — | Via catalog |
| **Together AI** | `together.kdl` | — | — | Via catalog |
| **Kilo** | `kilo.kdl` | `kilo.kdl` | — | Via catalog |
| **Z.ai** | `zai.kdl` | `zai.kdl` | `zai.kdl` | Via catalog |
| **SambaNova** | `sambanova.kdl` | — | — | Via catalog |
| **Cerebras** | — | `cerebras.kdl` | — | Via catalog |
| **Cloudflare** | — | `cloudflare-workers-ai.kdl` | — | Via catalog |
| **LiteLLM** | `litellm.kdl` | — | — | Via catalog |
| **Baseten** | — | `baseten.kdl` | — | Via catalog |
| **CoreWeave** | — | `coreweave.kdl` | — | Via catalog |
| **DeepInfra** | — | `deepinfra.kdl` | — | Via catalog |
| **Novita AI** | `novita.kdl` | — | — | Via catalog |
| **SiliconFlow** | `siliconflow.kdl` | — | — | Via catalog |
| **Scaleway** | `scaleway.kdl` | — | — | Via catalog |
| **Modal** | `modal.kdl` | — | — | Via catalog |
| **Chutes** | — | `chutes.kdl` | — | Via catalog |
| **Snowflake** | `snowflake.kdl` | — | — | Via catalog |
| **Liquid AI** | `liquid.kdl` | — | — | Via catalog |
| **Bifrost** | — | `bifrost.kdl` | — | Via catalog |
| **Vercel AI Gateway** | `vercel-ai-gateway.kdl` | — | — | Via catalog |
| **Perplexity** | — | `perplexity.kdl` | — | Via catalog |
| **StepFun** | `stepfun.kdl` | — | `stepfun.kdl` | Via catalog |
| **Zhipu** | — | `zhipu-coding-plan.kdl` | — | Via catalog |
| **Qianfan** | `qianfan.kdl` | — | — | Via catalog |
| **AI21** | — | — | — | `ai21.kdl` taxonomy |
| **GLM** | — | — | `glm.kdl` | Via catalog |
| **GPT-OSS** | — | — | `gpt-oss.kdl` | Via catalog |
| **Gemini/Gemma** | — | — | `gemini.kdl`, `gemma.kdl` | Via catalog |
| **Bytedance** | — | — | — | `bytedance.kdl` taxonomy |
| **Baidu** | — | — | `baidu.kdl` | Via catalog |

### Server-Side Capabilities

| Capability | Location | Status |
|---|---|---|
| **Advisor / Watchdog** | `packages/coding-agent/src/advisor/` | ✅ Native — WATCHDOG.yml roster, multi-model, fallback chains |
| **Embeddings** | `embeddings-server.ts` | ✅ Native |
| **Images** | `images-server.ts` | ✅ Native |
| **Speech** | `speech-server.ts` | ✅ Native |
| **Transcriptions** | `transcriptions-server.ts` | ✅ Native |
| **Video** | `video-server.ts` | ✅ Native |
| **Rerank** | `rerank-server.ts` | ✅ Native |
| **SystemOne** | `systemone-server.ts` | ✅ Native |

### Authentication Infrastructure

| Component | Location | Features |
|---|---|---|
| **Auth Broker** | `packages/ai/src/auth-broker/` | OAuth, API key rotation, credential store, refresh, policy, health checks |
| **OAuth Registry** | `packages/ai/src/registry/oauth/` | OAuth flow management, token refresh |
| **AWS Credentials** | `aws-credentials.ts` | AWS SigV4, IAM roles |
| **Google Auth** | `google-auth.ts` | Google OAuth, service accounts |

### Model Catalog

| Component | Location | Features |
|---|---|---|
| **Model Catalog** | `packages/catalog/` | Model discovery, pricing, thinking capabilities, provider models |
| **Catalog Dialect** | `packages/ai/src/dialect/catalog.ts` | Provider-specific model metadata |

### Agent Orchestration

| Component | Location | Features |
|---|---|---|
| **Task/Subagent** | `packages/coding-agent/src/task/` | Task DAG, subagent spawning, worktree isolation |
| **Async Jobs** | `packages/coding-agent/src/async/` | Background job manager, durable execution |
| **Session** | `packages/coding-agent/src/session/` | Session persistence, recovery |
| **Thread** | `packages/coding-agent/src/thread/` | Worker threads, RPC between main/worker |
| **Isolation** | `crates/natives/src/iso.rs` | Native isolation backends (Apfs, Btrfs, ZFS, Overlayfs, Projfs) |
| **OVNFS** | `packages/coding-agent/src/ovnfs/` | Copy-on-write filesystem isolation |

### Extension System

| Component | Location | Features |
|---|---|---|
| **Extension API** | `packages/coding-agent/src/extensibility/` | Full extension API with lifecycle hooks, tools, commands, UI |
| **RPC Mode** | `packages/coding-agent/src/modes/rpc/` | JSONL stdio protocol for external control |
| **ACP Mode** | `packages/coding-agent/src/modes/acp/` | Agent Client Protocol |
| **MCP** | `packages/coding-agent/src/mcp/` | Model Context Protocol |
| **JSON-RPC** | `packages/coding-agent/src/jsonrpc/` | JSON-RPC server/client |
| **Subprocess** | `packages/coding-agent/src/subprocess/` | Process management, pools |
| **Worktree** | `packages/coding-agent/src/worktree/` | Git worktree isolation |
| **Secrets** | `packages/coding-agent/src/secrets/` | Credential vault, keychain |

## What OMPv1 Does NOT Provide (Extension Gap)

| Capability | OMPv1 Native? | Extension Provides? |
|---|---|---|
| **Batch APIs** | ❌ No | ✅ 8 providers implemented |
| **Server-side tools (non-Advisor)** | ❌ Partial (Advisor only) | ✅ xAI, OpenRouter, Mistral tools |
| **Harness orchestration** | ❌ No | ✅ 22 adapters |
| **Sandbox isolation (external)** | ✅ Native (Apfs, Btrfs, ZFS) | ✅ OVNFS, Vercel, E2B/VibeMon wrappers |
| **AI SDK compatibility** | ❌ No | ✅ `AISDKHarnessAgent` wrapper |
| **A2A/ACP/MCP protocols** | ✅ ACP, MCP native | ✅ A2A protocol added |
| **Agent SDK wrappers** | ❌ No | ✅ 4 provider SDKs wrapped |
| **macOS Keychain adapter** | ❌ No | ✅ Swift-based adapter |

## Key Finding (MAJOR CORRECTION)

**OMPv1's catalog covers virtually ALL major providers.** The previous research claim of "87 provider files" was incomplete — it counted only `packages/ai/src/providers/*.ts` but missed the entire catalog system (`packages/catalog/src/compat/rules/`) with 107 provider definitions, 111 auth rules, 19 model classes, and 23 taxonomy entries.

**Providers previously claimed as "missing" are ALL present in OMPv1:** Meta/Muse, Qwen, Mistral, Cohere, MiniMax, Moonshot/Kimi, Xiaomi/MiMo, DeepSeek, Groq, HuggingFace, NVIDIA, Fireworks, Together, Kilo, Z.ai, Devin, SambaNova, Cerebras, Cloudflare, LiteLLM, Baseten, CoreWeave, DeepInfra, Novita, SiliconFlow, Scaleway, Modal, Chutes, Snowflake, Liquid AI, Bifrost, Vercel AI Gateway, Perplexity, StepFun, Zhipu, Qianfan, AI21, GLM, GPT-OSS, Gemini/Gemma, Bytedance, Baidu, and more.

**The extension's provider packages (qwen, together, mistral, cloudflare) are largely duplicating catalog entries that already exist.** The extension's unique value is:
1. **Batch APIs** — Not in OMPv1 natively. ✅ 8 providers implemented.
2. **Server-side tools** — Partially native (Advisor/Watchdog). Extension adds Tool Search, Programmatic Tools, xAI/OpenRouter/Mistral tools.
3. **Harness orchestration** — Not in OMPv1. ✅ 22 adapters.
4. **Sandbox isolation** — OMPv1 native (Apfs, Btrfs, ZFS). Extension adds VibeMon/E2B cross-platform.
5. **AI SDK compatibility** — Not in OMPv1. ✅ `AISDKHarnessAgent` wrapper.
6. **A2A/ACP/MCP protocols** — ACP/MCP native in OMPv1. Extension adds A2A protocol.
7. **Agent SDK wrappers** — Not in OMPv1. ✅ 4 provider SDKs wrapped.
8. **macOS Keychain adapter** — Not in OMPv1. ✅ Swift-based adapter.
