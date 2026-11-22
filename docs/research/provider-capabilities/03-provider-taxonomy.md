# Provider Taxonomy — 12 Overlapping Categories

## Category 1 — Foundation Model Developers

| Vendor | Models | Native API | OMPv1 Provider | Extension Package |
|---|---|---|---|---|
| **Anthropic** | Claude Sonnet, Opus, Haiku | `/v1/messages` | ✅ `anthropic.ts` | ✅ `@omp-provider-capabilities/anthropic` |
| **OpenAI** | GPT-4o, o1, o3 | `/v1/chat/completions` | ✅ `openai-responses.ts` | ✅ `@omp-provider-capabilities/openai` |
| **Google** | Gemini 2.0, 2.5 Pro | `/v1beta/models` | ✅ `google.ts` | — |
| **xAI** | Grok-3, Grok-4 | `/v1/chat/completions` | ✅ `xai-base-url.ts` | ✅ `@omp-provider-capabilities/xai` |
| **Meta** | Llama 3.x, Muse models | Via providers | Via providers | ✅ Muse via harness |
| **Alibaba/Qwen** | Qwen-Max, Qwen-Plus | Dashscope API | — | ✅ `@omp-provider-capabilities/qwen` |
| **DeepSeek** | DeepSeek-V3, R1 | `/v1/chat/completions` | — | ✅ DSH harness |
| **Mistral AI** | Mistral Large, Small | `/v1/chat/completions` | — | ✅ `@omp-provider-capabilities/mistral` |
| **Moonshot/Kimi** | Kimi K2 | Kimi API | ✅ `kimi.ts` | ✅ Kimi harness |
| **Devin** | SWE-2, SWE-1.7, Kevin-32B | Devin API | ✅ `devin.ts` | ✅ Devin harness |

## Category 2 — Direct Inference APIs

All providers above expose direct inference APIs. The extension adds batch API access for cost optimization.

## Category 3 — Hosted Inference Platforms

| Platform | Models | Free Tier | Extension Package |
|---|---|---|---|
| **Cloudflare Workers AI** | 129+ via AI Gateway | ✅ Free tier | ✅ `@omp-provider-capabilities/cloudflare` |
| **Together AI** | 200+ open-source | ✅ Free credits | ✅ `@omp-provider-capabilities/together` |
| **Hugging Face** | 150K+ models | ✅ Free tier | — |
| **GroqCloud** | Llama, Mixtral | ✅ Free tier | — |
| **NVIDIA** | Various | ✅ Free credits | — |
| **Fireworks AI** | Open-source | Paid | — |

## Category 4 — Model Gateways and Aggregators

| Gateway | Models | OMPv1 | Extension |
|---|---|---|---|
| **OpenRouter** | 640+ | ✅ `openrouter-generation.ts` | ✅ `@omp-provider-capabilities/openrouter` |
| **Vercel AI Gateway** | Any | — | — |
| **Kilo Gateway** | 500+ | — | ✅ Kilo harness |
| **Portkey** | Any | — | Rejected — OMPv1 has native routing |

## Category 5 — Cloud AI Platforms

| Platform | OMPv1 | Extension |
|---|---|---|
| **Amazon Bedrock** | ✅ `amazon-bedrock.ts` | — |
| **Azure OpenAI** | ✅ `azure-openai-responses.ts` | — |
| **Google Vertex AI** | ✅ `google-vertex.ts` | — |

## Category 6 — Coding-Agent Ecosystems

| Harness | Control Interface | Extension Adapter |
|---|---|---|
| **Claude Code** | CLI `-p` | ✅ `claude-code.ts` |
| **OpenAI Codex** | App Server | ✅ `codex-app-server.ts` |
| **OMP/Pi** | RPC JSONL | ✅ `omp-rpc.ts` |
| **Devin** | ACP + REST | ✅ `devin.ts` |
| **DSH (DeepSeek)** | Headless CLI | ✅ `dsh.ts` |
| **Qwen Code** | CLI `-p` | ✅ `qwen-code.ts` |
| **Kiro** | ACP | ✅ `kiro.ts` |
| **Kilo Code** | ACP | ✅ `kilo-code.ts` |
| **Kimi Code** | CLI + ACP | ✅ `kimi-code.ts` |
| **Mistral Vibe** | CLI `--prompt` | ✅ `mistral-vibe.ts` |
| **Hermes Agent** | REST API | ✅ `hermes-agent.ts` |
| **Xiaomi MiMo** | CLI `-p` | ✅ `mimo-code.ts` |
| **Command Code** | CLI `-p` | ✅ `command-code.ts` |
| **OpenCode** | HTTP/SSE | ✅ `opencode.ts` |
| **Cline** | CLI `--json` | ✅ `cline.ts` |
| **Cursor** | CLI `agent -p` | ✅ `cursor.ts` |
| **Deep Agents** | CLI `-n` | ✅ `deepagents.ts` |
| **fx (Vercel Labs)** | CLI + ACP | ✅ `fx.ts` |
| **GitHub Copilot** | CLI `-p` | ✅ `github-copilot.ts` |
| **Grok Build** | CLI + ACP | ✅ `grok-build.ts` |
| **Meta Muse Code** | CLI `exec` | ✅ `muse-code.ts` |
| **JetBrains Junie** | ACP + headless | ✅ `junie.ts` |

## Category 7 — Agent Harnesses and Runtimes

| Harness | Type | Extension |
|---|---|---|
| **OMPv1** | Native runtime | N/A |
| **Vercel AI SDK** | Library abstraction | ✅ Compatibility wrapper |
| **Mastra** | Agent framework | Rejected |
| **Strands Agents** | Agent framework | Rejected |

## Category 8 — Agent SDKs and Frameworks

| SDK | Provider | Extension Wrapper |
|---|---|---|
| **Claude Agent SDK** | Anthropic | ✅ `packages/anthropic/src/agent-sdk.ts` |
| **OpenAI Agents SDK** | OpenAI | ✅ `packages/openai/src/agent-sdk.ts` |
| **Mistral SDK** | Mistral | ✅ `packages/mistral/src/agent-sdk.ts` |
| **xAI SDK** | xAI | ✅ `packages/xai/src/agent-sdk.ts` |
| **Vercel AI SDK** | Multi-provider | ✅ Compatibility layer only |

## Category 9 — Agent Interoperability Protocols

| Protocol | Purpose | Extension |
|---|---|---|
| **A2A** | Cross-provider delegation | ✅ `packages/core/src/a2a.ts` |
| **ACP** | IDE-agent communication | ✅ `packages/core/src/acp.ts` |
| **MCP** | Tool sharing | ✅ `packages/core/src/mcp.ts` |

## Category 10 — Authentication

| Method | OMPv1 Native | Extension |
|---|---|---|
| **API keys** | ✅ Auth broker | ✅ Credential resolver |
| **OAuth** | ✅ Auth broker | — |
| **macOS Keychain** | ❌ | ✅ `@omp-provider-capabilities/keychain` |
| **AWS IAM** | ✅ `aws-credentials.ts` | — |

## Category 11 — Local Inference

**Explicitly excluded.** No local inference research or implementation.

## Category 12 — AI Development Environments

| Environment | Integration | Extension |
|---|---|---|
| **JetBrains IDEs** | Junie ACP | ✅ `@omp-provider-capabilities/junie` |
| **Cursor** | CLI adapter | ✅ `cursor.ts` |
| **VS Code** | Copilot adapter | ✅ `github-copilot.ts` |
