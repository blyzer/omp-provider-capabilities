# Provider Capability Matrix

**Date:** 2026-11-21
**OMPv1 Version:** commit from `~/repositories/omp/` (Bazel monorepo, TypeScript/Rust)
**Extension API:** `ExtensionAPI` from `@oh-my-pi/pi-coding-agent`

## Classification Legend

| Classification | Meaning |
|---|---|
| **Already supported** | OMP provides this natively |
| **Composable** | Can be built by combining existing OMP APIs |
| **Extension-implementable** | Fully implementable within an extension |
| **Requires native change** | Missing OMP API surface; needs RFC |
| **Unsupported** | Not available from the upstream provider |

## Capability Matrix

### 1. Provider Capability Registry

| Requirement | Existing API | Can reuse? | Limitation | Decision |
|---|---|---|---|---|
| Provider identity | `Model.provider` | ✓ | N/A | Extension-implementable |
| Model compatibility | `ctx.models.list()` | ✓ | N/A | Extension-implementable |
| Feature availability | No feature API | ✗ | N/A | Extension-implementable (custom) |
| Stable vs beta status | No beta marker | ✗ | N/A | Extension-implementable (custom) |
| Request headers | `BeforeProviderRequestEvent` | Partial | `payload: unknown` | **Requires native change** (RFC B) |
| Request-body fields | `BeforeProviderRequestEvent` | Partial | No mutation API | **Requires native change** (RFC B) |
| Server-side tools | No server-side tool API | ✗ | N/A | **Requires native change** (RFC B) |
| Response blocks | `AfterProviderResponseEvent` | Partial | Read-only | **Requires native change** (RFC B) |
| Authentication | `ctx.modelRegistry` | ✓ | N/A | Extension-implementable |
| Costs | No cost API in extension | ✗ | N/A | Extension-implementable (custom) |

### 2. Anthropic Advisor Tool (maker server tool — not Watchdog)

| Requirement | Existing API | Can reuse? | Limitation | Decision |
|---|---|---|---|---|
| Enable/disable Advisor Tool | Extension `anthropic_advisor_call` | ✓ (direct HTTP) | Outside OMP chat pipeline | **Extension-implementable** until RFC B |
| Beta headers | Direct HTTP `anthropic-beta` | ✓ | Cannot inject into OMP chat yet | **Extension-implementable** (RFC B for native) |
| Server-side tool defs | Direct HTTP `tools: [advisor_20260301]` | ✓ | Same | **Extension-implementable** |
| Response block preservation | Direct HTTP response JSON | Partial | Chat pipeline still read-only | **Requires native change** (RFC B) for in-chat |
| Watchdog Advisor | OMPv1 `packages/coding-agent/src/advisor/` | ✓ | Different product | **OMPv1 native** — keep both |

### 3. Batch APIs

| Requirement | Existing API | Can reuse? | Limitation | Decision |
|---|---|---|---|---|
| Anthropic Message Batches | No batch API | ✗ | N/A | Extension-implementable (HTTP) |
| OpenAI Batch API | No batch API | ✗ | N/A | Extension-implementable (HTTP) |
| Durable persistence | `pi.appendEntry()` | ✓ | N/A | Extension-implementable |
| Status polling | No scheduler | ✗ | N/A | Extension-implementable (manual) |
| Request correlation | No correlation API | ✗ | N/A | Extension-implementable (custom) |

### 4. Credential Resolution

| Requirement | Existing API | Can reuse? | Limitation | Decision |
|---|---|---|---|---|
| Environment variables | `process.env` | ✓ | N/A | Extension-implementable |
| OMP stored credentials | `ctx.modelRegistry` | ✓ | N/A | Extension-implementable |
| Keychain | No keychain API | ✗ | N/A | **Requires native change** (RFC A) |
| Credential profiles | No profile API | ✗ | N/A | **Requires native change** (RFC A) |
| Secret-safe handling | No secret API | ✗ | N/A | Extension-implementable (custom) |

### 5. Multi-Provider Support

| Provider | OMP Support | Batch API | Package | Status |
|---|---|---|---|---|
| Anthropic | ✓ Native | Message Batches | `anthropic` | ✅ Implemented |
| OpenAI | ✓ Native | Batch API | `openai` | ✅ Implemented |
| xAI/Grok | OpenAI-compatible | OpenAI-compatible batch | `xai` | ✅ Implemented |
| OpenRouter | OpenAI-compatible | OpenAI-compatible batch | `openrouter` | ✅ Implemented |
| Mistral | OpenAI-compatible | OpenAI-compatible batch | `mistral` | ✅ Implemented |
| Together AI | OpenAI-compatible | OpenAI-compatible batch | `together` | ✅ Implemented |
| Qwen/Alibaba | OpenAI-compatible | OpenAI-compatible batch | `qwen` | ✅ Implemented |
| Cloudflare | Workers AI | Queue-based async | `cloudflare` | ✅ Implemented |
| **Devin (Cognition)** | Native API (SWE-2, SWE-1.7, SWE-1.6) | No batch | — | Inference provider + harness |
| **Meta** | Meta Model API (Muse Spark, Muse Wonder, Muse Ember) | No batch | — | Inference provider + Muse Code harness |
| Google Gemini | ✓ Native | No native batch | — | Research only |
| Groq | OpenAI-compatible | No native batch | — | Research only |
| Azure OpenAI | OpenAI-compatible | No native batch | — | Research only |
| Amazon Bedrock | Native API | No native batch | — | Research only |
| Fireworks AI | OpenAI-compatible | No native batch | — | Research only |
| Cerebras | OpenAI-compatible | No native batch | — | Research only |
| Cohere | Native API | No native batch | — | Research only |
| DeepInfra | OpenAI-compatible | No native batch | — | Research only |

## 6. Harness Orchestration

The `harness` package provides unified control over 20 external coding-agent harnesses.

### Harness Compatibility Matrix

| Harness | Protocol | Session | Streaming | Cancellation | Resumption | Package |
|---|---|---|---|---|---|---|
| **OMP/Pi RPC** | JSONL stdio | ✓ | ✓ | ✓ | ✓ | `harness` |
| **Claude Code** | Structured CLI | ✓ | ✓ | ✓ | ✓ | `harness` |
| **Codex App Server** | JSON-RPC HTTP + SSE | ✓ | ✓ SSE | ✓ | ✓ | `harness` |
| **OpenCode** | HTTP/SSE REST API | ✓ | ✓ SSE | ✓ | ✓ | `harness` |
| **DSH (DeepSeek)** | Headless CLI NDJSON | ✓ | ✓ | ✓ | ✓ | `harness` |
| **Devin AI** | ACP stdio + REST | ✓ | ✓ | ✓ | ✓ | `harness` |
| **Qwen Code** | Structured CLI | ✓ | ✓ | ✓ | ✓ | `harness` |
| **Kiro** | ACP stdio | ✓ | ✓ | ✓ | ✓ | `harness` |
| **Kilo Code** | ACP stdio | ✓ | ✓ | ✓ | ✓ | `harness` |
| **Kimi Code** | CLI + ACP | ✓ | ✓ | ✓ | ✓ | `harness` |
| **Mistral Vibe** | Structured CLI | ✓ | ✓ | ✓ | ✓ | `harness` |
| **Hermes Agent** | REST API + SSE | ✓ | ✓ SSE | ✓ | ✓ | `harness` |
| **Xiaomi MiMo Code** | Structured CLI | ✓ | ✓ | ✓ | ✓ | `harness` |
| **Command Code** | Structured CLI | ✓ | ✓ | ✓ | ✓ | `harness` |
| **Cline** | Structured CLI | ✓ | ✓ | ✓ | ✓ | `harness` |
| **Cursor** | Headless CLI | ✓ | ✓ | ✓ | ✓ | `harness` |
| **Deep Agents** | Python CLI | ✓ | ✓ | ✓ | ✓ | `harness` |
| **fx (Vercel Labs)** | CLI + ACP | ✓ | ✓ | ✓ | ✓ | `harness` |
| **GitHub Copilot** | Headless CLI | ✓ | ✓ | ✓ | ✓ | `harness` |
| **Grok Build** | CLI + ACP | ✓ | ✓ | ✓ | ✓ | `harness` |

### Sandbox Providers

| Sandbox | Isolation Type | Required Dependencies | Use Case |
|---|---|---|---|
| **JustBashSandbox** | Path restrictions | None | Local development |
| **OvnfsSandbox** | Copy-on-write filesystem | `ovnfs` binary (auto-detected) | OMP1-native isolation |
| **VercelSandbox** | VM isolation | `@ai-sdk/sandbox-vercel` (optional) | Production use |
| **E2B/VibeMon Sandbox** | MicroVM isolation | `@e2b/sdk` (optional) | Self-hosted/cloud |

### AI SDK Compatibility

The `AISDKHarnessAgent` wrapper converts `HarnessEvent` streams to AI SDK `TextStreamPart` format:

| Harness Event | AI SDK TextStreamPart |
|---|---|
| `message` | `text-delta` |
| `tool_requested` | `tool-call` |
| `tool_completed` | `tool-result` |
| `usage` | `finish` with usage data |
| `turn_completed` | `step-map` update |

## Native API Gaps Summary

| Gap | Impact | RFC |
|---|---|---|
| No custom header injection | Cannot enable Anthropic beta features | RFC B |
| No request body mutation | Cannot add server-side tool definitions | RFC B |
| No response interception | Cannot preserve provider-native response blocks | RFC B |
| No credential profiles | Cannot configure named credential sources | RFC A |
| No keychain API | Cannot access macOS Keychain from extension | RFC A |
| No settings schema registration | Cannot integrate extension settings into native UI | RFC A |
