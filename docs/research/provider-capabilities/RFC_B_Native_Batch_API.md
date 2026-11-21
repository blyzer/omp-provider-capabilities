# RFC B: Native Batch API and Request/Response Transformation

**Status:** Proposed
**Date:** 2026-11-21
**Author:** Junie (OMP Provider Capabilities Extension)
**Depends on:** None (independent of RFC A)

## 1. Motivation

The `omp-provider-capabilities` extension was designed to support provider-native batch execution and beta features. During implementation, four critical gaps in the OMPv1 extension API were identified that prevent full implementation:

1. **No custom header injection** — Extensions cannot inject custom headers (e.g., `anthropic-beta`) into provider requests. The `BeforeProviderRequestEvent` hook provides read-only access to request metadata but no mutation API.
2. **No request body transformation** — Extensions cannot modify the request body to add server-side tool definitions, beta feature parameters, or provider-native configuration.
3. **No response interception** — Extensions cannot intercept or modify provider responses to preserve provider-native response blocks (e.g., Advisor continuation states, Tool Search results).
4. **No native batch execution** — OMP provides no API for submitting, tracking, or collecting asynchronous batch jobs. The extension must implement batch APIs as standalone HTTP clients, bypassing OMP's provider layer entirely.

These gaps force the extension to:
- Implement batch APIs as standalone HTTP clients (bypassing OMP's credential resolution, retry logic, and telemetry)
- Document beta features as "requires native change" without implementing them
- Skip Advisor Tool, Tool Search, and Programmatic Tool Calling entirely
- Duplicate provider authentication logic instead of reusing OMP's credential system

## 2. Goals

1. Enable extensions to inject custom headers into provider requests (beta headers, authentication).
2. Enable extensions to transform request bodies (add server-side tools, beta parameters).
3. Enable extensions to intercept and modify provider responses (preserve native response blocks).
4. Provide a native batch execution API for asynchronous provider jobs.
5. Integrate batch execution with OMP's session lifecycle and telemetry.
6. Maintain backward compatibility with existing extensions and hooks.

## 3. Non-Goals

1. Replacing OMP's existing provider infrastructure.
2. Introducing a second agent runtime or scheduler.
3. Supporting batch execution for all providers simultaneously.
4. Real-time streaming for batch results (batch is inherently asynchronous).
5. Modifying OMP's core request/response types.

## 4. Design

### 4.1. Request Transformation Hook

The current `BeforeProviderRequestEvent` is read-only. Enhance it to support mutation:

**Current API:**
```typescript
interface BeforeProviderRequestEvent {
  type: "before_provider_request";
  provider: string;
  model: string;
  payload: unknown;  // Read-only, unknown type
}
```

**Proposed API:**
```typescript
interface BeforeProviderRequestEvent {
  type: "before_provider_request";
  provider: string;
  model: string;
  headers: Record<string, string>;           // Mutable: custom headers
  body: unknown;                              // Mutable: request body
  betaHeaders?: Record<string, string>;       // New: beta header injection
}

type BeforeProviderRequestEventResult = {
  headers?: Record<string, string>;           // Merge into request headers
  body?: unknown;                             // Replace request body
  betaHeaders?: Record<string, string>;       // Inject provider beta headers
  cancel?: boolean;                           // New: cancel this request
} | void;
```

**Design decisions:**
- `headers` are merged, not replaced, to preserve OMP's internal headers.
- `body` replacement is opt-in; returning `void` preserves the original body.
- `betaHeaders` are a dedicated field for provider beta headers (e.g., `anthropic-beta`).
- `cancel: true` allows extensions to abort requests (e.g., ineligible batch requests).

### 4.2. Response Interception Hook

The current `AfterProviderResponseEvent` is read-only. Enhance it to support mutation:

**Current API:**
```typescript
interface AfterProviderResponseEvent {
  type: "after_provider_response";
  provider: string;
  model: string;
  response: AssistantMessage;  // Read-only
}
```

**Proposed API:**
```typescript
interface AfterProviderResponseEvent {
  type: "after_provider_response";
  provider: string;
  model: string;
  response: AssistantMessage;                    // Mutable
  rawMetadata?: Record<string, unknown>;         // Provider-native metadata
  usage?: { inputTokens: number; outputTokens: number; cacheWriteTokens?: number; cacheReadTokens?: number };
}

type AfterProviderResponseEventResult = {
  response?: AssistantMessage;                   // Replace response
  preserveBlocks?: string[];                     // Response block types to preserve across turns
  metadata?: Record<string, unknown>;            // Extension-added metadata
} | void;
```

**Design decisions:**
- `preserveBlocks` tells OMP which response block types to carry forward to the next turn.
- `rawMetadata` exposes provider-native metadata (e.g., batch job IDs, Advisor state).
- `usage` provides structured token usage data for cost tracking.

### 4.3. Server-Side Tool Registration

Add to `ExtensionAPI`:

```typescript
interface ServerSideTool {
  name: string;
  provider: string;
  type: string;              // Provider-specific tool type (e.g., "advisor", "tool_search")
  config?: Record<string, unknown>;
  models?: string[];         // Optional: limit to specific models
  beta?: boolean;            // Whether this requires a beta header
}

registerServerSideTool(tool: ServerSideTool): void;
unregisterServerSideTool(name: string): void;
listServerSideTools(): ServerSideTool[];
```

**Design decisions:**
- Server-side tools are registered per-extension and merged into the request body.
- `beta: true` tools automatically trigger beta header injection.
- `models` limits tool registration to compatible models.

### 4.4. Native Batch Execution

Add to `ExtensionAPI`:

```typescript
type BatchStatus = "pending" | "submitting" | "in_progress" | "completed" | "failed" | "cancelled";

interface BatchHandle {
  id: string;
  provider: string;
  model: string;
  status: BatchStatus;
  createdAt: number;
  submittedAt?: number;
  completedAt?: number;
  requestCount: number;
  completedCount: number;
  failedCount: number;
  submit(): Promise<void>;
  cancel(): Promise<void>;
  results(): Promise<BatchResult[]>;
  status(): Promise<BatchStatus>;
}

interface BatchRequest {
  model: string;
  messages: Array<{ role: string; content: unknown }>;
  customId?: string;              // Correlation ID
  maxTokens?: number;
  temperature?: number;
  tools?: unknown[];
}

interface BatchResult {
  customId: string;
  request: BatchRequest;
  response?: AssistantMessage;
  error?: { code: string; message: string };
  usage?: { inputTokens: number; outputTokens: number };
  cost?: number;                  // Provider-reported cost
}

// On ExtensionAPI:
createBatch(provider: string, requests: BatchRequest[]): Promise<BatchHandle>;
listBatches(provider?: string, status?: BatchStatus): Promise<BatchHandle[]>;
onBatchStatusChanged(handler: (handle: BatchHandle) => void): () => void;
```

**Design decisions:**
- `BatchHandle` is the primary abstraction for batch jobs.
- `customId` enables request/result correlation independent of result order.
- `onBatchStatusChanged` provides real-time status updates.
- Batch handles are durable — they survive session restarts.

### 4.5. Provider Capability Metadata

Add a provider capability API for feature discovery:

```typescript
interface ProviderCapability {
  provider: string;
  feature: string;
  stable: boolean;
  models?: string[];
  requiresBetaHeader?: string;
  requiresServerSideTool?: string;
  batchCompatible?: boolean;
  documentation?: string;
}

listProviderCapabilities(provider?: string): ProviderCapability[];
```

**Design decisions:**
- Capabilities are declared by extensions and validated by OMP.
- `batchCompatible` marks features compatible with batch execution.
- `requiresBetaHeader` specifies the exact beta header name.

## 5. Security Considerations

1. **Header injection safety** — Extensions can only add headers, not remove OMP's internal headers (authorization, user-agent).
2. **Body mutation validation** — OMP validates that mutated bodies maintain required fields (model, messages).
3. **Response block preservation** — Only explicitly declared block types are preserved; unknown blocks are filtered.
4. **Batch credential isolation** — Batch jobs use the same credential resolution as interactive requests. No separate credential store.
5. **Server-side tool authorization** — Extensions must explicitly register server-side tools; OMP validates tool names against provider schemas.

## 6. Backward Compatibility

1. **Additive APIs** — All new methods and fields are additive. Existing hooks continue to work with read-only behavior.
2. **Hook result compatibility** — Existing hook handlers that return `void` continue to work. New fields are optional.
3. **Batch API opt-in** — Extensions must explicitly call `createBatch()`. No automatic batch behavior.
4. **Provider layer transparency** — OMP's provider layer continues to work without extensions. Extensions enhance, not replace.

## 7. Testing Strategy

1. **Unit tests** — Test header injection, body mutation, and response interception logic.
2. **Integration tests** — Test batch submission, status polling, and result collection with mocked providers.
3. **Provider fixture tests** — Use recorded protocol fixtures to verify request/response transformation.
4. **Security tests** — Verify extensions cannot remove internal headers or inject malicious body content.
5. **DURABILITY tests** — Verify batch handles survive session restarts and can be recovered.

## 8. Rollout Plan

1. **Phase 1** — Implement request transformation hook (headers + body mutation).
2. **Phase 2** — Implement response interception hook (preserve blocks + metadata).
3. **Phase 3** — Implement server-side tool registration.
4. **Phase 4** — Implement native batch execution API.
5. **Phase 5** — Implement provider capability metadata API.

## 9. Alternatives Considered

1. **Extension-level HTTP clients** — Rejected as the primary solution because it duplicates OMP's provider layer, credential resolution, and telemetry. The extension currently uses this approach as a workaround.
2. **Provider-specific hooks** — Rejected because it requires OMP to know about every provider's beta features. Generic hooks are more extensible.
3. **Full request/response middleware** — Rejected as too powerful; extensions should have scoped access, not full middleware control.

## 10. Open Questions

1. Should batch execution be integrated with OMP's existing scheduler or be a separate subsystem?
2. How should OMP handle provider-native response blocks that it doesn't understand?
3. Should server-side tools be registered globally or per-session?
4. How should batch cost estimation work — provider-reported or extension-calculated?

## 11. Related

- RFC A: Unified Extension Configuration (independent, may provide credential profiles for batch)
- Anthropic Advisor Tool API
- Anthropic Tool Search API
- Anthropic Message Batches API
- OpenAI Batch API
- OMP issue #12990: Extension settings integration
- OMP issue #4677: Credential management