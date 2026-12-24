# Capability Ownership Registry

## Canonical Capability IDs

Each capability has a stable ID, owner, and interface.

### Batch Execution

| Capability ID | Description | Owner | Interface |
|---|---|---|---|
| `batch.submit` | Submit batch job | Extension (`core`) | `BatchStateMachine` |
| `batch.poll` | Poll batch status | Extension (`core`) | `BatchStateMachine` |
| `batch.anthropic` | Anthropic `/v1/messages/batches` | Extension (`anthropic`) | `AnthropicBatchClient` |
| `batch.openai` | OpenAI `/v1/batches` | Extension (`openai`) | `OpenAIBatchClient` |
| `batch.xai` | xAI `/v1/batches` | Extension (`xai`) | `xAIBatchClient` |
| `batch.openrouter` | OpenRouter `/v1/batches` | Extension (`openrouter`) | `OpenRouterBatchClient` |
| `batch.qwen` | Qwen batch (OpenAI-compatible) | Extension (`qwen`) | `QwenBatchClient` |
| `batch.together` | Together batch (OpenAI-compatible) | Extension (`together`) | `TogetherBatchClient` |
| `batch.mistral` | Mistral batch (OpenAI-compatible) | Extension (`mistral`) | `MistralBatchClient` |
| `batch.cloudflare` | Cloudflare async batch | Extension (`cloudflare`) | `CloudflareBatchClient` |
| `batch.openai-compatible` | File-based batch (OpenAI, Qwen; extended by Together, Mistral) | Extension (`core`) | `OpenAICompatibleBatchClient` |

### Server-Side Tools

| Capability ID | Description | Owner | Interface |
|---|---|---|---|
| `tool.anthropic-advisor` | Anthropic **Advisor Tool** (Messages server tool) | Extension (`anthropic`) | `anthropic_advisor_call` / `DirectHTTPClient` |
| `omp.advisor-watchdog` | OMPv1 session Watchdog Advisor | **OMPv1 native** | `packages/coding-agent/src/advisor/` |
| `tool.tool-search` | Anthropic Tool Search | Extension (`anthropic`) | `DirectHTTPClient` |
| `tool.programmatic` | Anthropic Programmatic Tools | Extension (`anthropic`) | `DirectHTTPClient` |
| `tool.code-interpreter` | OpenAI Code Interpreter (hosted) | Extension (`openai`) | Responses direct call |
| `tool.openai-web-search` | OpenAI hosted web_search in Responses | Extension (`openai`) — optional; prefer OMP browse | Responses direct call |
| `tool.file-search` | OpenAI File Search | Extension (`openai`) | Responses direct call |
| `tool.xai-web-search` | xAI hosted web search | Extension (`xai`) — optional; prefer OMP browse | DirectHTTP |
| `tool.xai-x-search` | xAI X Search | Extension (`xai`) | DirectHTTP |
| `tool.xai-code-exec` | xAI Code Execution | Extension (`xai`) | DirectHTTP |
| `tool.mistral-code-exec` | Mistral Code Execution | Extension (`mistral`) | DirectHTTP |
| `tool.mistral-web-search` | Mistral Web Search | Extension (`mistral`) — optional; prefer OMP browse | DirectHTTP |
| `tool.openrouter-shell` | OpenRouter Shell | Extension (`openrouter`) — prefer OMP bash | DirectHTTP |
| `tool.openrouter-web-search` | OpenRouter Web Search | Extension (`openrouter`) — optional; prefer OMP browse | DirectHTTP |
| `omp.web-search` | OMPv1 browse/search stack | **OMPv1 native** | `web_search` tool |
| `omp.prompt-cache` | Chat prompt-cache keys / warming | **OMPv1 native** | `PromptCacheCaps` / ContextSpec |

### Harness Orchestration

| Capability ID | Description | Owner | Interface |
|---|---|---|---|
| `harness.driver` | Unified harness interface | Extension (`harness`) | `HarnessDriver` |
| `harness.registry` | Capability-based selection | Extension (`harness`) | `HarnessRegistry` |
| `harness.session` | Session management | Extension (`harness`) | `SessionManager` |
| `harness.orchestrator` | Multi-harness coordination | Extension (`harness`) | `Orchestrator` |
| `harness.adapter.claude-code` | Claude Code CLI | Extension (`harness`) | `ClaudeCodeAdapter` |
| `harness.adapter.codex` | Codex App Server | Extension (`harness`) | `CodexAppServerAdapter` |
| `harness.adapter.omp-rpc` | OMP/Pi RPC | Extension (`harness`) | `OMPRPCAdapter` |
| `harness.adapter.dsh` | DSH headless | Extension (`harness`) | `DSHAdapter` |
| `harness.adapter.devin` | Devin ACP + REST | Extension (`harness`) | `DevinAdapter` |
| `harness.adapter.qwen-code` | Qwen Code CLI | Extension (`harness`) | `QwenCodeAdapter` |
| `harness.adapter.kiro` | Kiro ACP | Extension (`harness`) | `KiroAdapter` |
| `harness.adapter.kilo-code` | Kilo Code ACP | Extension (`harness`) | `KiloCodeAdapter` |
| `harness.adapter.kimi-code` | Kimi Code CLI + ACP | Extension (`harness`) | `KimiCodeAdapter` |
| `harness.adapter.mistral-vibe` | Mistral Vibe via `vibe-acp` | Extension (`mistral-vibe`) | `MistralVibeAdapter` |
| `harness.adapter.hermes-agent` | Hermes REST API | Extension (`harness`) | `HermesAgentAdapter` |
| `harness.adapter.mimo-code` | Xiaomi MiMo CLI | Extension (`harness`) | `MiMoCodeAdapter` |
| `harness.adapter.command-code` | Command Code CLI | Extension (`harness`) | `CommandCodeAdapter` |
| `harness.adapter.opencode` | OpenCode HTTP/SSE | Extension (`harness`) | `OpenCodeAdapter` |
| `harness.adapter.cline` | Cline CLI | Extension (`harness`) | `ClineAdapter` |
| `harness.adapter.cursor` | Cursor CLI | Extension (`harness`) | `CursorAdapter` |
| `harness.adapter.deepagents` | Deep Agents CLI | Extension (`harness`) | `DeepAgentsAdapter` |
| `harness.adapter.fx` | fx CLI + ACP | Extension (`harness`) | `FxAdapter` |
| `harness.adapter.github-copilot` | GitHub Copilot CLI | Extension (`harness`) | `GitHubCopilotAdapter` |
| `harness.adapter.grok-build` | Grok Build CLI + ACP | Extension (`harness`) | `GrokBuildAdapter` |
| `harness.adapter.muse-code` | Meta Muse Code CLI | Extension (`harness`) | `MuseCodeAdapter` |
| `harness.adapter.junie` | JetBrains Junie ACP + headless | Extension (`harness`) | `JunieAdapter` |

### Sandbox Isolation

| Capability ID | Description | Owner | Interface |
|---|---|---|---|
| `sandbox.session` | Sandbox interface | Extension (`harness`) | `SandboxSession` |
| `sandbox.just-bash` | In-process isolation | Extension (`harness`) | `JustBashSandbox` |
| `sandbox.ovnfs` | CoW filesystem isolation | Extension (`harness`) | `OvnfsSandbox` |
| `sandbox.vercel` | Vercel VM isolation | Extension (`harness`) | `VercelSandbox` |
| `sandbox.e2b` | E2B/VibeMon microVM | Extension (`harness`) | `E2BSandbox` |
| `sandbox.native` | OMPv1 native isolation | **OMPv1 native** | `IsoBackendKind` |

### AI SDK Compatibility

| Capability ID | Description | Owner | Interface |
|---|---|---|---|
| `ai-sdk.harness-agent` | AI SDK wrapper | Extension (`harness`) | `AISDKHarnessAgent` |
| `ai-sdk.stream` | StreamTextResult conversion | Extension (`harness`) | `AISDKHarnessAgent.stream()` |
| `ai-sdk.generate` | GenerateTextResult conversion | Extension (`harness`) | `AISDKHarnessAgent.generate()` |

### Inter-Agent Protocols

| Capability ID | Description | Owner | Interface |
|---|---|---|---|
| `protocol.a2a` | Agent-to-Agent delegation | Extension (`core`) | `A2AServer` / `A2AClient` |
| `protocol.acp` | Agent Client Protocol | Extension (`core`) | `ACPHandler` / `ACPClient` |
| `protocol.mcp` | Model Context Protocol | Extension (`core`) | `MCPClient` / `RemoteMCPClient` |
| `protocol.acp.native` | OMPv1 ACP mode | **OMPv1 native** | `packages/coding-agent/src/modes/acp/` |
| `protocol.mcp.native` | OMPv1 MCP | **OMPv1 native** | `packages/coding-agent/src/mcp/` |

### Agent SDK Wrappers

| Capability ID | Description | Owner | Interface |
|---|---|---|---|
| `agent-sdk.anthropic` | Claude Agent SDK | Extension (`anthropic`) | `AnthropicAgentSDK` |
| `agent-sdk.openai` | OpenAI Agents SDK | Extension (`openai`) | `OpenAIAgentSDK` |
| `agent-sdk.mistral` | Mistral SDK | Extension (`mistral`) | `MistralAgentSDK` |
| `agent-sdk.xai` | xAI SDK | Extension (`xai`) | `xAIAgentSDK` |

### Credential Resolution

| Capability ID | Description | Owner | Interface |
|---|---|---|---|
| `credential.resolve` | Pluggable credential resolver | Extension (`core`) | `CredentialResolver` |
| `credential.env` | Environment variable adapter | Extension (`core`) | `EnvCredentialAdapter` |
| `credential.omp` | OMP stored credentials | Extension (`core`) | `OMPCredentialAdapter` |
| `credential.keychain` | macOS Keychain adapter | Extension (`keychain`) | `KeychainCredentialAdapter` |
| `credential.auth-broker` | OMPv1 auth broker | **OMPv1 native** | `packages/ai/src/auth-broker/` |

### Native OMPv1 Capabilities (Not in Extension)

| Capability ID | Description | Owner |
|---|---|---|
| `provider.anthropic` | Anthropic Messages API | OMPv1 native |
| `provider.openai` | OpenAI Responses/Completions | OMPv1 native |
| `provider.google` | Gemini API | OMPv1 native |
| `provider.bedrock` | Amazon Bedrock | OMPv1 native |
| `provider.azure` | Azure OpenAI | OMPv1 native |
| `provider.xai` | xAI Grok API | OMPv1 native |
| `provider.openrouter` | OpenRouter aggregation | OMPv1 native |
| `provider.kimi` | Kimi API | OMPv1 native |
| `provider.cursor` | Cursor provider | OMPv1 native |
| `provider.devin` | Devin inference | OMPv1 native |
| `provider.factory-droid` | Factory Droid | OMPv1 native |
| `provider.antigravity` | Antigravity CLI | OMPv1 native |
| `provider.kiro` | Kiro streaming | OMPv1 native |
| `provider.gitlab-duo` | GitLab Duo | OMPv1 native |
| `provider.github-copilot` | GitHub Copilot | OMPv1 native |
| `provider.apple-fm` | Apple Foundation Models | OMPv1 native |
| `provider.ollama` | Ollama local | OMPv1 native |
| `provider.pi-native` | OMP/Pi native | OMPv1 native |
| `model.catalog` | Model discovery & pricing | OMPv1 native |
| `auth.oauth` | OAuth flows | OMPv1 native |
| `auth.api-key` | API key management | OMPv1 native |
| `auth.aws-iam` | AWS credentials | OMPv1 native |
| `auth.google-oauth` | Google OAuth | OMPv1 native |
| `agent.task-dag` | Task DAG orchestration | OMPv1 native |
| `agent.subagent` | Subagent spawning | OMPv1 native |
| `agent.async-jobs` | Durable execution | OMPv1 native |
| `agent.session` | Session persistence | OMPv1 native |
| `agent.isolation` | Native isolation backends | OMPv1 native |
| `agent.ovnfs` | CoW filesystem | OMPv1 native |
| `agent.worktree` | Git worktree isolation | OMPv1 native |
| `agent.rpc` | JSONL stdio RPC | OMPv1 native |
| `extension.api` | Extension system | OMPv1 native |
| `server.advisor` | OMPv1 Watchdog Advisor (not Anthropic Advisor Tool) | OMPv1 native |
| `server.embeddings` | Embeddings server | OMPv1 native |
| `server.images` | Images server | OMPv1 native |
| `server.speech` | Speech server | OMPv1 native |
| `server.transcriptions` | Transcriptions server | OMPv1 native |
| `server.video` | Video server | OMPv1 native |
| `server.rerank` | Rerank server | OMPv1 native |
