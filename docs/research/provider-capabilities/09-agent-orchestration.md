# Agent Orchestration

## Protocols Implemented

| Protocol | Purpose | Location | OMPv1 Native? |
|---|---|---|---|
| **A2A** | Cross-provider agent delegation | `packages/core/src/a2a.ts` | ❌ Extension only |
| **ACP** | IDE-agent communication | `packages/core/src/acp.ts` | ✅ `packages/coding-agent/src/modes/acp/` |
| **MCP** | Tool sharing between agents | `packages/core/src/mcp.ts` | ✅ `packages/coding-agent/src/mcp/` |
| **JSONL stdio** | OMP/Pi RPC protocol | `packages/harness/src/adapter/omp-rpc.ts` | ✅ `packages/coding-agent/src/modes/rpc/` |
| **JSON-RPC HTTP** | Codex App Server | `packages/harness/src/adapter/codex-app-server.ts` | ❌ Extension only |
| **Structured CLI** | CLI-based harness control | `packages/harness/src/adapter/structured-cli.ts` | ❌ Extension only |

## Harness Orchestration Architecture

### HarnessDriver Contract
```typescript
interface HarnessDriver {
  id: string;
  name: string;
  capabilities(): HarnessCapabilities;
  start(request: HarnessTaskRequest): Promise<HarnessSession>;
  send(session: HarnessSession, input: HarnessInput): Promise<void>;
  events(session: HarnessSession): AsyncIterable<HarnessEvent>;
  status(session: HarnessSession): Promise<HarnessStatus>;
  cancel(session: HarnessSession): Promise<void>;
  resume?(session: HarnessSession): Promise<HarnessSession>;
  approve?(session: HarnessSession, decision: ApprovalDecision): Promise<void>;
}
```

### Event Normalization
All harness-specific events normalized to 16 event types:
- `session_created`, `session_resumed`, `turn_started`, `message`
- `tool_requested`, `tool_completed`, `permission_requested`, `permission_resolved`
- `file_modified`, `process_started`, `process_completed`, `usage`
- `retry`, `turn_completed`, `turn_failed`, `session_cancelled`

### Capability-Based Selection
The `HarnessRegistry` selects harnesses based on:
1. Required protocol (ACP, CLI, HTTP, JSONL)
2. Required capabilities (streaming, cancellation, permissions, etc.)
3. User preferences
4. Available credentials
5. OS compatibility

## Harness Adapter Inventory

| Adapter | Protocol | Session | Streaming | Cancellation | Permissions | Resumption |
|---|---|---|---|---|---|---|
| **OMP/Pi RPC** | JSONL stdio | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Claude Code** | Structured CLI | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Codex App Server** | JSON-RPC HTTP | ✅ | ✅ SSE | ✅ | ✅ | ✅ |
| **DSH** | Headless CLI | ✅ | ✅ NDJSON | ✅ SIGINT | ❌ | ✅ |
| **Devin** | ACP + REST | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Qwen Code** | Structured CLI | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Kiro** | ACP | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Kilo Code** | ACP | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Kimi Code** | CLI + ACP | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Mistral Vibe** | Structured CLI | ⚠️ One-shot | ❌ | ✅ SIGINT | ⚠️ Auto-approve | ❌ |
| **Hermes Agent** | REST API | ✅ | ✅ SSE | ✅ | ✅ | ✅ |
| **Xiaomi MiMo** | Structured CLI | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Command Code** | Structured CLI | ✅ | ✅ | ✅ | ✅ | ✅ |
| **OpenCode** | HTTP/SSE | ✅ | ✅ SSE | ✅ | ✅ | ✅ |
| **Cline** | Structured CLI | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Cursor** | Structured CLI | ✅ | ✅ JSON | ✅ | ✅ | ✅ |
| **Deep Agents** | Structured CLI | ✅ | ✅ JSON | ✅ | ✅ | ✅ |
| **fx** | CLI + ACP | ✅ | ✅ | ✅ | ✅ | ✅ |
| **GitHub Copilot** | Structured CLI | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Grok Build** | CLI + ACP | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Meta Muse Code** | Structured CLI | ✅ | ✅ JSONL | ✅ | ✅ | ✅ |
| **JetBrains Junie** | ACP + headless | ✅ | ✅ | ✅ | ✅ | ✅ |

## A2A Protocol

The A2A (Agent-to-Agent) protocol enables cross-provider agent delegation:
- `A2AServer` — Exposes agent capabilities for delegation
- `A2AClient` — Discovers and delegates to remote agents
- Based on Linux Foundation Agent-to-Agent v1.0 spec

## Integration with OMPv1

The harness extension integrates with OMPv1 via:
1. **ExtensionAPI** — 4 LLM tools (spawn, list, status, cancel), 2 slash commands
2. **Task/Subagent** — Reuses OMPv1 task DAG for harness coordination
3. **Async Jobs** — Reuses OMPv1 durable execution for long-running harnesses
4. **Session** — Reuses OMPv1 session persistence for harness state
5. **Worktree** — Reuses OMPv1 Git worktree isolation for harness workspaces
6. **Secrets** — Reuses OMPv1 credential vault for harness auth

## Key Design Decisions

1. **HarnessDriver over Vercel AI SDK** — 22 harnesses vs 5, native protocol access, durable execution
2. **Event normalization** — Provider-specific events mapped to 16 canonical types
3. **Capability-based selection** — Deterministic rules, not LLM-based selection
4. **OMPv1 integration** — Reuses task DAG, async jobs, session, worktree, secrets
5. **Sandbox layer** — 4 providers (JustBash, OVNFS, Vercel, E2B/VibeMon) for isolation
