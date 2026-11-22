# SDK and Framework Overlap Analysis

## SDKs Evaluated

| SDK | Provider | Unique Capabilities | OMPv1 Equivalent | Decision |
|---|---|---|---|---|
| **Vercel AI SDK** | Multi-provider | Harness abstraction, sandbox, `useChat` hooks | Partial — no harness, no sandbox | ✅ Compatibility layer only |
| **Claude Agent SDK** | Anthropic | Agent loop, tool use | OMPv1 has agent orchestration | ✅ Thin wrapper |
| **OpenAI Agents SDK** | OpenAI | Agent loop, handoffs | OMPv1 has agent orchestration | ✅ Thin wrapper |
| **Mistral SDK** | Mistral | Agents API, MCP | OMPv1 has MCP | ✅ Thin wrapper |
| **xAI SDK** | xAI | Agentic tools | No native xAI tools in OMPv1 | ✅ Thin wrapper |
| **Mastra** | Multi-provider | Agent framework, workflows | OMPv1 has task DAG, async jobs | ❌ Rejected |
| **Strands Agents** | AWS | Agent hooks, delegation | OMPv1 has hooks, subagents | ❌ Rejected |
| **Semantic Kernel** | Microsoft | Agent framework, memory | OMPv1 has memory, agents | ❌ Rejected |
| **Portkey** | Multi-provider | Routing, retry, fallback | OMPv1 has native routing/retry | ❌ Rejected |
| **LangChain** | Multi-provider | Agent graphs, tools | OMPv1 has task DAG | ❌ Rejected |
| **LangGraph** | Multi-provider | State machines, graphs | OMPv1 has task DAG | ❌ Rejected |

## Vercel AI SDK — Detailed Analysis

### Unique Capabilities
1. **Harness abstraction** — Unified API for coding-agent runtimes (5 harnesses)
2. **Sandbox providers** — VM-based execution isolation
3. **`useChat` React hooks** — AI SDK-compatible streams for UI

### Overlap with OMPv1
- **Streaming**: OMPv1 has native streaming — no need for AI SDK
- **Tool calling**: OMPv1 has native tool calling — no need for AI SDK
- **Structured output**: OMPv1 has native structured output — no need for AI SDK
- **Model providers**: OMPv1 has 87 provider files — no need for AI SDK

### Decision: Compatibility Layer Only
- Keep `AISDKHarnessAgent` wrapper for React `useChat` integration
- Do NOT adopt as primary abstraction
- Our HarnessDriver covers 22 harnesses vs Vercel's 5

## Mastra — Rejected

### Reasons
1. Agent framework duplicates OMPv1 task DAG and subagent system
2. Workflow engine duplicates OMPv1 async jobs
3. No unique capabilities beyond what OMPv1 provides
4. Adds unnecessary dependency overhead

## Strands Agents — Rejected

### Reasons
1. Agent hooks duplicate OMPv1 extension hooks
2. Delegation duplicates OMPv1 subagent spawning
3. AWS-specific, limits portability
4. No unique capabilities

## Semantic Kernel — Rejected

### Reasons
1. Generic agent framework duplicates OMPv1 orchestration
2. Memory system duplicates OMPv1 session management
3. Microsoft-specific, limits portability
4. No unique capabilities

## Portkey — Rejected

### Reasons
1. Routing duplicates OMPv1 native provider routing
2. Retry duplicates OMPv1 native retry
3. Fallback duplicates OMPv1 native fallback
4. No unique capabilities

## Agent SDK Wrappers — Kept

### Rationale
The 4 Agent SDK wrappers (Anthropic, OpenAI, Mistral, xAI) are kept because:
1. They provide provider-native agent control that OMPv1 doesn't expose
2. They are thin wrappers (~100 lines each) with optional peer dependencies
3. They gracefully degrade to direct HTTP if SDK package isn't installed
4. They enable programmatic agent control beyond what HarnessDriver provides

### Implementation
- `packages/anthropic/src/agent-sdk.ts` — Wraps `@anthropic-ai/claude-agent-sdk`
- `packages/openai/src/agent-sdk.ts` — Wraps `@openai/agents`
- `packages/mistral/src/agent-sdk.ts` — Wraps `@mistralai/mistralai`
- `packages/xai/src/agent-sdk.ts` — Wraps `@xai-official/sdk`

## Summary

| SDK | Decision | Reason |
|---|---|---|
| Vercel AI SDK | ✅ Compatibility layer | Harness + sandbox + `useChat` integration |
| Claude Agent SDK | ✅ Thin wrapper | Provider-native agent control |
| OpenAI Agents SDK | ✅ Thin wrapper | Provider-native agent control |
| Mistral SDK | ✅ Thin wrapper | Provider-native agent control |
| xAI SDK | ✅ Thin wrapper | Provider-native agent control |
| Mastra | ❌ Rejected | Duplicates OMPv1 orchestration |
| Strands Agents | ❌ Rejected | Duplicates OMPv1 hooks |
| Semantic Kernel | ❌ Rejected | Duplicates OMPv1 agents |
| Portkey | ❌ Rejected | Duplicates OMPv1 routing |
| LangChain | ❌ Rejected | Duplicates OMPv1 task DAG |
| LangGraph | ❌ Rejected | Duplicates OMPv1 task DAG |
