# OMPv1 Capability Audit

## Native Provider Infrastructure

OMPv1 (`~/repositories/omp`) provides extensive native provider infrastructure. The extension should **not** duplicate these capabilities.

### Provider Implementations (87 files)

Location: `packages/ai/src/providers/`

| Provider | Files | Key Features |
|---|---|---|
| **Anthropic** | `anthropic.ts`, `anthropic-client.ts`, `anthropic-wire.ts`, `anthropic-state.ts`, `anthropic-threads.ts`, `anthropic-compaction.ts`, `anthropic-headers.ts`, `anthropic-http-options.ts`, `anthropic-identity.ts`, `anthropic-images.ts`, `anthropic-messages-server.ts`, `anthropic-messages-server-schema.ts`, `anthropic-signature.ts`, `anthropic-slow-mode.ts`, `anthropic-user-profiles.ts` | Full Messages API, streaming, tool use, thinking, images, compaction, user profiles |
| **OpenAI** | `openai-responses.ts`, `openai-completions.ts`, `openai-shared.ts`, `openai-responses-server.ts`, `openai-responses-wire.ts`, `openai-responses-state.ts`, `openai-responses-session.ts`, `openai-chat-server.ts`, `openai-chat-wire.ts`, `openai-chat-server-schema.ts`, `openai-chat-wire.ts`, `openai-codex-responses.ts`, `openai-codex-state.ts`, `openai-codex-transport.ts`, `openai-codex-compaction.ts`, `openai-codex-attestation.ts`, `openai-configuration-update.ts`, `openai-data-uri.ts`, `openai-reasoning-fallback.ts`, `openai-request-error.ts`, `openai-responses-server-schema.ts`, `openai-anthropic-shim.ts` | Responses API, Completions API, Codex integration, structured output |
| **Google** | `google.ts`, `google-vertex.ts`, `google-shared.ts`, `google-types.ts`, `google-auth.ts`, `google-gemini-cli.ts` | Gemini API, Vertex AI, OAuth, Gemini CLI harness |
| **xAI** | `xai-base-url.ts` | Grok API via OpenAI-compatible endpoint |
| **Amazon Bedrock** | `amazon-bedrock.ts`, `bedrock-anthropic.ts`, `bedrock-mantle.ts`, `bedrock-request-metadata.ts`, `aws-credentials.ts`, `aws-eventstream.ts`, `aws-sigv4.ts` | Full Bedrock support, Anthropic on Bedrock, AWS SigV4 auth |
| **Azure** | `azure-openai-responses.ts` | Azure OpenAI Responses API |
| **OpenRouter** | `openrouter-generation.ts` | Model aggregation via OpenRouter |
| **Kimi** | `kimi.ts` | Moonshot Kimi API |
| **Cursor** | `cursor.ts`, `cursor-pi-args.ts` | Cursor provider integration |
| **Devin** | `devin.ts` | Devin AI inference provider |
| **Factory Droid** | `factory-droid.ts` | Factory Droid agent harness |
| **Antigravity CLI** | `antigravity-cli.ts`, `antigravity-cli/host.ts` | Google's Antigravity coding agent |
| **Kiro** | `kiro/stream.ts` | Kiro streaming provider |
| **GitLab** | `gitlab-duo.ts`, `gitlab-duo-workflow.ts` | GitLab Duo integration |
| **GitHub Copilot** | `github-copilot-headers.ts` | GitHub Copilot headers |
| **Apple** | `apple-foundation-models.ts` | Apple Foundation Models |
| **Ollama** | `ollama.ts` | Local Ollama support |
| **PI Native** | `pi-native-client.ts`, `pi-native-server.ts` | OMP/Pi native protocol |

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

## Key Finding

**The extension correctly focuses on capabilities OMPv1 does NOT provide.** The main areas are:
1. Batch APIs for cost optimization (50% discount)
2. Server-side tools beyond Advisor (xAI, OpenRouter, Mistral)
3. External harness orchestration (22 coding-agent runtimes)
4. AI SDK compatibility for React UI integration
5. A2A protocol for cross-provider agent delegation
