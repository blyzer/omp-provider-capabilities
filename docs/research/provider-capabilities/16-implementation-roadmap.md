# Implementation Roadmap

## P0 — Complete (Already Implemented)

| Item | Status | Details |
|---|---|---|
| **12 npm packages** | ✅ Published v0.1.2 | core, keychain, anthropic, openai, xai, openrouter, qwen, together, mistral, cloudflare, harness, junie |
| **22 Harness adapters** | ✅ Implemented | All major coding-agent runtimes with public control interfaces |
| **4 Sandbox providers** | ✅ Implemented | JustBash, OVNFS, Vercel, E2B/VibeMon |
| **AI SDK compatibility** | ✅ Implemented | `AISDKHarnessAgent` wrapper |
| **Agent SDK wrappers** | ✅ Implemented | Anthropic, OpenAI, Mistral, xAI |
| **A2A/ACP/MCP protocols** | ✅ Implemented | Cross-agent communication |
| **Batch APIs** | ✅ Implemented | 8 providers (Anthropic, OpenAI, xAI, OpenRouter, Qwen, Together, Mistral, Cloudflare) |
| **Server-side tools** | ✅ Implemented | xAI, OpenRouter, Mistral, Anthropic (Tool Search/Programmatic Tools) |
| **CI auto-publish** | ✅ Working | Publishes on merge to `main` |
| **Tests** | ✅ 184 pass | 344 expect() calls, 0 failures |

## P1 — High Priority (Next Implementation Cycle)

| Item | Priority | Effort | Dependencies | Acceptance Criteria |
|---|---|---|---|---|
| **AsyncJobManager integration** | P1 | Medium | OMPv1 async jobs | Orchestrator uses OMPv1 durable execution |
| **Antigravity CLI adapter** | P1 | Low | None | `agy -p` adapter with JSON output |
| **Merge PR #13** | P1 | — | Junie adapter | Junie package published on npm |

## P2 — Medium Priority

| Item | Priority | Effort | Dependencies | Acceptance Criteria |
|---|---|---|---|---|
| **Native isolation delegation** | P2 | Medium | OMPv1 IsoBackendKind | JustBashSandbox delegates to OMPv1 native |
| **OAuth credential adapter** | P2 | Medium | OMPv1 auth broker | OAuth flows via extension credential resolver |
| **Free-tier verification** | P2 | Low | None | Updated free-tier inventory with current quotas |
| **Gemini batch API** | P2 | Low | Google batch endpoint | Batch client for Gemini API |

## P3 — Low Priority

| Item | Priority | Effort | Dependencies | Acceptance Criteria |
|---|---|---|---|---|
| **OMP2 Python extension** | P3 | High | OMP2 extension API | Python-based extension for OMP2 |
| **Additional harness adapters** | P3 | Medium | Harness control interfaces | New adapters for emerging harnesses |
| **Performance benchmarks** | P3 | Medium | None | Measured startup time, memory, throughput |
| **Integration tests** | P3 | Medium | Live harness access | End-to-end tests with real harnesses |

## P4 — Future Considerations

| Item | Priority | Effort | Dependencies | Acceptance Criteria |
|---|---|---|---|---|
| **Capability-aware selection** | P4 | High | Model catalog | LLM-assisted harness selection with deterministic validation |
| **Cost optimization** | P4 | Medium | Usage tracking | Automatic batch API selection for cost savings |
| **Multi-region support** | P4 | High | Provider endpoints | Region-aware harness selection |
| **Verification integration** | P4 | High | OMPv1 verification | Harness results validated by OMPv1 verification |

## Dependencies

```
P0 (Complete)
  ↓
P1: AsyncJobManager integration → P2: Native isolation delegation
P1: Antigravity CLI adapter → Independent
P1: Merge PR #13 → Independent
  ↓
P2: OAuth credential adapter → P3: OMP2 Python extension
P2: Free-tier verification → Independent
P2: Gemini batch API → Independent
  ↓
P3: Additional harness adapters → P4: Capability-aware selection
P3: Performance benchmarks → P4: Cost optimization
P3: Integration tests → P4: Verification integration
```

## Timeline

| Phase | Duration | Deliverables |
|---|---|---|
| **P0** | Complete | 12 packages, 22 adapters, sandbox, AI SDK, tests |
| **P1** | 1-2 weeks | AsyncJobManager integration, Antigravity adapter, PR #13 merge |
| **P2** | 2-4 weeks | Native isolation, OAuth adapter, free-tier verification, Gemini batch |
| **P3** | 4-8 weeks | OMP2 extension, new adapters, benchmarks, integration tests |
| **P4** | 8-12 weeks | Capability selection, cost optimization, multi-region, verification |

## Acceptance Criteria

The work is complete when:
- ✅ All P0 items are implemented, tested, and published
- ✅ P1 items are implemented and merged
- ✅ Research artifacts are complete (19 docs + 5 machine-readable files)
- ✅ No OMPv1 core changes required
- ✅ All capabilities delivered via extensions
- ✅ Extension is compatible with OMP2 via standard protocols
