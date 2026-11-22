# OMP2 Compatibility

## OMP2 Architecture Overview

OMP2 (`~/repositories/oh-my-pi/`) is a Rust-based rewrite with 50+ crates:

| Crate | Purpose |
|---|---|
| `adw` | Agent-Driven Workflows |
| `agent` | Agent execution |
| `ai` | AI provider infrastructure |
| `catalog` | Model catalog |
| `driver` | Execution driver |
| `contract` | Contract verification |
| `rpc` | JSON-RPC protocol |
| `verification` | Verification infrastructure |

### Extensions
- `provider-pack` — Python-based provider extensions
- `workflows` — Python-based workflow extensions

## Compatibility Analysis

### Protocols — Compatible

| Protocol | OMPv1 | OMP2 | Extension |
|---|---|---|---|
| **ACP** | ✅ Native | ✅ Native | ✅ `packages/core/src/acp.ts` |
| **MCP** | ✅ Native | ✅ Native | ✅ `packages/core/src/mcp.ts` |
| **A2A** | ✅ Extension | ✅ Compatible | ✅ `packages/core/src/a2a.ts` |
| **JSON-RPC** | ✅ Native | ✅ Native (`rpc` crate) | ✅ Used by Codex adapter |

### Capabilities — Migration Path

| Capability | OMPv1 | OMP2 | Migration |
|---|---|---|---|
| **Batch APIs** | Extension only | Extension only | No change needed |
| **Server-side tools** | Extension only | Extension only | No change needed |
| **Harness orchestration** | Extension only | Extension only | No change needed |
| **Sandbox isolation** | Extension + native | Extension + native | Use OMP2 native isolation |
| **AI SDK compat** | Extension only | Extension only | No change needed |
| **Agent SDK wrappers** | Extension only | Extension only | No change needed |

### OMP2 Native Capabilities

| Capability | OMP2 Crate | Extension Equivalent |
|---|---|---|
| **ADW Workflows** | `adw` | None — OMP2 native |
| **Native executor** | `driver` | None — OMP2 native |
| **Verification** | `verification` | None — OMP2 native |
| **Typed IR** | Multiple | None — OMP2 native |
| **Session journal** | Multiple | None — OMP2 native |
| **Checkpointing** | Multiple | None — OMP2 native |

## Compatibility Strategy

### What Stays the Same
1. **Standard protocols** (ACP, A2A, MCP) — These are protocol-agnostic and work across OMPv1 and OMP2
2. **Batch API clients** — Provider-specific HTTP clients are framework-agnostic
3. **Server-side tool clients** — Provider-specific HTTP clients are framework-agnostic
4. **Harness adapters** — External harness control is framework-agnostic
5. **Credential resolver** — Pluggable credential pattern is framework-agnostic

### What Needs Adaptation
1. **Extension API** — OMP2 uses Python-based extensions (`provider-pack`, `workflows`)
2. **Sandbox integration** — OMP2 has native isolation; extension should delegate to it
3. **Session management** — OMP2 has native session journal; extension should integrate
4. **Task orchestration** — OMP2 has ADW workflows; extension should integrate

### What Does Not Migrate
1. **OMPv1-specific internals** — Direct imports from OMPv1 packages
2. **TypeScript-specific patterns** — Need Rust equivalents for OMP2
3. **Bun runtime assumptions** — OMP2 uses Rust runtime

## Recommendations

1. **Use standard protocols** (ACP, A2A, MCP) rather than OMPv1-specific internals
2. **Keep provider clients framework-agnostic** — HTTP clients work with any framework
3. **Design for portability** — Avoid OMPv1-specific imports in extension code
4. **Plan for Python extensions** — OMP2 uses Python-based extension system
5. **Integrate with OMP2 native capabilities** — ADW, verification, session journal

## OMP2 Extension Architecture

The OMP2 extension system uses Python-based extensions:
- `extensions/provider-pack/` — Provider capabilities
- `extensions/workflows/` — Workflow definitions

The TypeScript extension would need to be rewritten in Python for OMP2, or a bridge layer would be needed to allow TypeScript extensions to run alongside OMP2's Rust core.

## Key Finding

**The extension's protocol-based approach (ACP, A2A, MCP) ensures OMP2 compatibility.** The provider-specific HTTP clients (batch APIs, server-side tools) and harness adapters are framework-agnostic and can be reused with minimal changes. The main migration cost is the extension API layer (TypeScript → Python) and integration with OMP2's native capabilities (ADW, verification, session journal).
