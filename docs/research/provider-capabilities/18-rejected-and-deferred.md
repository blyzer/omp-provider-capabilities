# Rejected and Deferred

## Rejected SDKs

### Mastra
- **Reason:** Duplicates OMPv1 task DAG and subagent system
- **Evidence:** OMPv1 has `packages/coding-agent/src/task/` with full task DAG, subagent spawning, worktree isolation
- **Decision:** Reject — no unique capabilities

### Strands Agents
- **Reason:** Duplicates OMPv1 extension hooks and subagent delegation
- **Evidence:** OMPv1 has `packages/coding-agent/src/extensibility/` with lifecycle hooks, tools, commands
- **Decision:** Reject — no unique capabilities

### Semantic Kernel
- **Reason:** Duplicates OMPv1 agent orchestration and memory system
- **Evidence:** OMPv1 has `packages/coding-agent/src/session/` with session persistence and recovery
- **Decision:** Reject — no unique capabilities

### Portkey
- **Reason:** Duplicates OMPv1 native routing, retry, and fallback
- **Evidence:** OMPv1 has native provider routing with retry and fallback in `packages/ai/src/`
- **Decision:** Reject — no unique capabilities

### LangChain / LangGraph
- **Reason:** Duplicates OMPv1 task DAG
- **Evidence:** OMPv1 has task DAG, async jobs, subagent orchestration
- **Decision:** Reject — no unique capabilities

## Rejected Capabilities

### Local Inference
- **Reason:** OMPv1 already has Ollama support (`ollama.ts`)
- **Scope:** Explicitly excluded by task requirements
- **Decision:** Reject — out of scope

### Replacing OMPv1 Watchdog with Anthropic Advisor Tool (or vice versa)
- **Reason:** Different products — Watchdog is session review; Anthropic Advisor Tool is a maker Messages server tool
- **Evidence:** `advisor_20260301` + beta `advisor-tool-2026-03-01` vs `packages/coding-agent/src/advisor/`
- **Decision:** Keep both — maker advisor tools remain on the extension surface (`anthropic_advisor_call`)

### Gemini CLI Adapter
- **Reason:** Replaced by Antigravity CLI (`agy -p`)
- **Evidence:** Antigravity CLI is Google's current coding agent, supersedes Gemini CLI
- **Decision:** Defer — implement Antigravity adapter instead

### Cursor CDP-based Adapter
- **Reason:** Only unofficial Chrome DevTools Protocol scraping available
- **Evidence:** No official API, only `--remote-debugging-port` hack
- **Decision:** Reject — unsupported interface
- **Correction:** Cursor HAS public CLI via `cursor-agent` npm package — adapter implemented

## Deferred Items

### OMP2 Python Extension
- **Reason:** OMP2 uses Python-based extension system
- **Timeline:** P3 — after OMPv1 extension is stable
- **Dependencies:** OMP2 extension API stabilization

### Performance Benchmarks
- **Reason:** Requires production workload data
- **Timeline:** P3 — after P1/P2 items are complete
- **Dependencies:** Live harness access

### Integration Tests
- **Reason:** Requires live harness access and paid API credentials
- **Timeline:** P3 — opt-in tests
- **Dependencies:** Harness accounts and credentials

### Capability-Aware Selection
- **Reason:** Requires model catalog integration and LLM-assisted selection
- **Timeline:** P4 — future consideration
- **Dependencies:** OMPv1 model catalog, LLM selection validation

### Cost Optimization
- **Reason:** Requires usage tracking and cost data
- **Timeline:** P4 — future consideration
- **Dependencies:** Usage accounting, cost reporting

### Multi-Region Support
- **Reason:** Requires provider endpoint discovery per region
- **Timeline:** P4 — future consideration
- **Dependencies:** Provider regional endpoints

### Verification Integration
- **Reason:** Requires OMPv1 verification infrastructure
- **Timeline:** P4 — future consideration
- **Dependencies:** OMPv1 verification API

## Negative Recommendations

### Do NOT adopt Vercel AI SDK as primary abstraction
- **Reason:** Our HarnessDriver covers 22 harnesses vs Vercel's 5
- **Alternative:** Keep `AISDKHarnessAgent` as compatibility layer only

### Do NOT create another credential store
- **Reason:** OMPv1 has comprehensive auth broker
- **Alternative:** Use extension credential resolver with OMPv1 auth broker

### Do NOT create another agent framework
- **Reason:** OMPv1 has full agent orchestration (task DAG, subagents, async jobs)
- **Alternative:** Use OMPv1 native orchestration

### Do NOT implement local inference
- **Reason:** OMPv1 has Ollama support, explicitly excluded by task
- **Alternative:** Use OMPv1's Ollama provider

### Do NOT modify OMPv1 or OMP2 core
- **Reason:** Extension-only approach
- **Alternative:** Document native gaps for future RFCs

### Do NOT duplicate OMPv1 native Advisor
- **Reason:** OMPv1 has full Advisor with WATCHDOG.yml
- **Alternative:** Use OMPv1 native Advisor

### Do NOT use JustBashSandbox for production
- **Reason:** OMPv1 provides native isolation (Apfs, Btrfs, ZFS, Overlayfs)
- **Alternative:** Use OMPv1 native isolation or VibeMon/E2B for cross-platform
