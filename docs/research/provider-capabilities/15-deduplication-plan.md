# Deduplication Plan

## What to Reuse

### OMPv1 Native Capabilities

| Capability | OMPv1 Location | Action |
|---|---|---|
| **Advisor/Watchdog** | `packages/coding-agent/src/advisor/` | ✅ Reuse — do not implement in extension |
| **Native isolation** | `crates/natives/src/iso.rs` | ✅ Reuse — prefer over JustBashSandbox |
| **OVNFS** | `packages/coding-agent/src/ovnfs/` | ✅ Reuse — integrated via OvnfsSandbox |
| **Auth broker** | `packages/ai/src/auth-broker/` | ✅ Reuse — for OAuth flows |
| **Model catalog** | `packages/catalog/` | ✅ Reuse — for model discovery |
| **Task DAG** | `packages/coding-agent/src/task/` | ✅ Reuse — for harness coordination |
| **Async jobs** | `packages/coding-agent/src/async/` | ✅ Reuse — for durable execution |
| **Session** | `packages/coding-agent/src/session/` | ✅ Reuse — for session persistence |
| **Worktree** | `packages/coding-agent/src/worktree/` | ✅ Reuse — for workspace isolation |
| **RPC mode** | `packages/coding-agent/src/modes/rpc/` | ✅ Reuse — for OMP-to-OMP control |
| **ACP mode** | `packages/coding-agent/src/modes/acp/` | ✅ Reuse — for ACP protocol |
| **MCP** | `packages/coding-agent/src/mcp/` | ✅ Reuse — for tool sharing |
| **Provider implementations** | `packages/ai/src/providers/` | ✅ Reuse — 87 provider files |

## What to Compose

### Extension + OMPv1 Composition

| Extension Component | Composes With | Result |
|---|---|---|
| **Credential resolver** | OMPv1 auth broker | Pluggable credential resolution |
| **Harness orchestrator** | OMPv1 task DAG | Multi-harness coordination |
| **OvnfsSandbox** | OMPv1 OVNFS | CoW filesystem isolation |
| **AISDKHarnessAgent** | OMPv1 streaming | AI SDK-compatible streams |
| **A2A protocol** | OMPv1 ACP/MCP | Cross-provider delegation |

## What to Consolidate

### Already Consolidated

| Component | Before | After | Savings |
|---|---|---|---|
| **Structured CLI adapters** | 7 × 400 lines | 1 base class + 7 × 100 lines | 2,282 lines |
| **OpenAI-compatible batch** | 3 separate clients | 1 `OpenAIBatchClient` | ~600 lines |

## What to Enhance

### Future Enhancements

| Component | Enhancement | Priority |
|---|---|---|
| **Orchestrator** | Integrate with OMPv1 AsyncJobManager | P1 |
| **JustBashSandbox** | Delegate to OMPv1 native isolation | P2 |
| **Credential resolver** | Add OAuth adapter | P2 |
| **Harness adapters** | Add Antigravity CLI adapter | P2 |

## What to Delegate

### Delegate to OMPv1

| Capability | Current Owner | Delegate To |
|---|---|---|
| **OAuth flows** | Extension (partial) | OMPv1 auth broker |
| **Durable execution** | Extension orchestrator | OMPv1 AsyncJobManager |
| **Production isolation** | JustBashSandbox | OMPv1 native isolation |

## What to Reject

### Rejected Capabilities

| Capability | Reason |
|---|---|
| **Mastra SDK** | Duplicates OMPv1 task DAG |
| **Strands Agents** | Duplicates OMPv1 hooks |
| **Semantic Kernel** | Duplicates OMPv1 agents |
| **Portkey** | Duplicates OMPv1 routing |
| **Local inference** | OMPv1 has Ollama support |
| **Watchdog clone of Anthropic Advisor Tool** | Different products — keep maker Advisor Tool on extension |

## What to Leave Unchanged

### No Changes Needed

| Component | Reason |
|---|---|
| **12-package structure** | Optimal — core + provider extensions |
| **Agent SDK wrappers** | Justified — optional peer deps |
| **Event normalization** | Correct — 16 canonical types |
| **Capability-based selection** | Correct — deterministic rules |
| **A2A protocol** | Correct — standard protocol |

## Summary

| Action | Count | Examples |
|---|---|---|
| **Reuse** | 13 | Advisor, OVNFS, auth broker, task DAG, async jobs, session, worktree, RPC, ACP, MCP, providers |
| **Compose** | 5 | Credential resolver + auth broker, orchestrator + task DAG, OvnfsSandbox + OVNFS, AI SDK + streaming, A2A + ACP/MCP |
| **Consolidate** | 2 | Structured CLI adapters, OpenAI-compatible batch |
| **Enhance** | 4 | AsyncJobManager integration, native isolation delegation, OAuth adapter, Antigravity adapter |
| **Delegate** | 3 | OAuth → auth broker, durable execution → AsyncJobManager, production isolation → native |
| **Reject** | 6 | Mastra, Strands, Semantic Kernel, Portkey, local inference, Watchdog↔Advisor Tool conflation |
| **Unchanged** | 5 | 12-package structure, Agent SDK wrappers, event normalization, capability selection, A2A |
