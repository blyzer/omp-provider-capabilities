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

### 2. Anthropic Advisor Tool

| Requirement | Existing API | Can reuse? | Limitation | Decision |
|---|---|---|---|---|
| Enable/disable Advisor | No advisor tool API | ✗ | `AgentKind.ADVISOR` is session-level | **Requires native change** (RFC B) |
| Beta headers | `BeforeProviderRequestEvent` | Partial | Cannot inject headers | **Requires native change** (RFC B) |
| Server-side tool defs | No server-side tool API | ✗ | N/A | **Requires native change** (RFC B) |
| Response block preservation | `AfterProviderResponseEvent` | Partial | Read-only | **Requires native change** (RFC B) |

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

| Provider | OMP Support | Batch API | Extension Strategy |
|---|---|---|---|
| Anthropic | ✓ Native | Message Batches | Direct HTTP integration |
| OpenAI | ✓ Native | Batch API | Direct HTTP integration |
| Google Gemini | ✓ Native | No native batch | Research only |
| Groq | OpenAI-compatible | No native batch | Research only |
| xAI/Grok | OpenAI-compatible | No native batch | Research only |
| OpenRouter | OpenAI-compatible | No native batch | Research only |
| Mistral | OpenAI-compatible | No native batch | Research only |
| Together AI | OpenAI-compatible | No native batch | Research only |
| Azure OpenAI | OpenAI-compatible | No native batch | Research only |
| Amazon Bedrock | Native API | No native batch | Research only |
| Fireworks AI | OpenAI-compatible | No native batch | Research only |
| Cerebras | OpenAI-compatible | No native batch | Research only |
| Cohere | Native API | No native batch | Research only |
| DeepInfra | OpenAI-compatible | No native batch | Research only |

## Native API Gaps Summary

| Gap | Impact | RFC |
|---|---|---|
| No custom header injection | Cannot enable Anthropic beta features | RFC B |
| No request body mutation | Cannot add server-side tool definitions | RFC B |
| No response interception | Cannot preserve provider-native response blocks | RFC B |
| No credential profiles | Cannot configure named credential sources | RFC A |
| No keychain API | Cannot access macOS Keychain from extension | RFC A |
| No settings schema registration | Cannot integrate extension settings into native UI | RFC A |
