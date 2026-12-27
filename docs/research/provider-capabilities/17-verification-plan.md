# Verification Plan

> Historical. The current baseline and the proposed plan are in [20](20-verification-audit.md) to [23](23-verification-implementation-plan.md).

## Deterministic Checks

### TypeScript Compilation
- **Command**: `tsc --noEmit`
- **Scope**: All 12 packages
- **Expected**: 0 errors
- **Current**: ✅ 0 errors

### Unit Tests
- **Command**: `bun test`
- **Scope**: All test files
- **Expected**: All pass, 0 failures
- **Current**: ✅ 184 pass, 0 fail, 344 expect() calls

## Contract Tests

### Batch API Contracts
| Provider | Test | Expected |
|---|---|---|
| Anthropic | Submit batch job | Job ID returned |
| Anthropic | Poll batch status | Status returned |
| OpenAI | Submit batch job | Job ID returned |
| OpenAI-compatible | Submit batch job | Job ID returned |

### Harness Driver Contracts
| Adapter | Test | Expected |
|---|---|---|
| OMP/Pi RPC | Start session | Session created |
| OMP/Pi RPC | Send message | Message delivered |
| OMP/Pi RPC | Cancel session | Session cancelled |
| Claude Code | Start session | Session created |
| Claude Code | Stream events | Events normalized |
| Codex App Server | Create thread | Thread ID returned |
| Codex App Server | Resume session | Session resumed |

### Sandbox Contracts
| Provider | Test | Expected |
|---|---|---|
| JustBash | Path restriction | Access denied outside workspace |
| JustBash | Command allowlist | Blocked command rejected |
| JustBash | Env sanitization | Sensitive vars stripped |
| OVNFS | CoW checkout | Isolated filesystem |
| OVNFS | Diff tracking | Changes tracked |

## Integration Tests

### Harness Integration (Opt-in)
| Harness | Test | Expected |
|---|---|---|
| Claude Code | End-to-end task | Task completed |
| Codex | End-to-end task | Task completed |
| OMP/Pi | RPC round-trip | Response received |

**Note:** Integration tests require live harness access and are opt-in (not in CI).

## Performance Benchmarks

| Metric | Target | Measurement |
|---|---|---|
| **Startup time** | < 1s | Time to create harness adapter |
| **Memory usage** | < 100MB | RSS during harness execution |
| **Event throughput** | > 100 events/s | Events processed per second |
| **Cancellation latency** | < 500ms | Time from cancel() to process termination |
| **Restart recovery** | < 2s | Time to resume session after restart |

## Acceptance Gates

### Before Merge
- [ ] TypeScript compilation: 0 errors
- [ ] Unit tests: All pass
- [ ] No credential leaks in logs
- [ ] No OMPv1 core changes
- [ ] Documentation updated

### Before Release
- [ ] All packages published to npm
- [ ] omppackages.com listings updated
- [ ] README.md accurate
- [ ] INSTALLATION.md accurate
- [ ] CAPABILITY_MATRIX.md accurate

## Test Coverage

| Component | Tests | Expect calls | Coverage |
|---|---|---|---|
| Core (batch, credentials, eligibility) | 21 | 37 | High |
| Harness (registry, session, orchestrator) | 35 | 62 | High |
| Harness adapters (22 adapters) | 114 | 197 | Medium |
| Sandbox + AI SDK | 20 | 34 | High |
| Junie provider | 17 | 28 | High |
| **Total** | **184** | **344** | **High** |

## CI Pipeline

| Step | Command | Expected |
|---|---|---|
| **TypeScript check** | `tsc --noEmit` | 0 errors |
| **Tests** | `bun test` | All pass |
| **Auto-publish** | `bash scripts/publish.sh publish` | All packages published |
