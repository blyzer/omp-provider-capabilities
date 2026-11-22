# Free-Tier Prioritization

## Scoring Methodology

Each provider is scored on a 0-5 scale across 8 criteria:

| Criterion | Weight | Description |
|---|---|---|
| Verified recurring free utility | 25% | Confirmed free tier with recurring quota |
| Net-new capability value | 25% | Unique capabilities not in OMPv1 |
| Programmatic integration feasibility | 15% | Easy to integrate via API |
| Capability completeness | 10% | Full feature set available |
| Reliability and quota usability | 10% | Quota is practical for agentic use |
| Dependency and implementation simplicity | 5% | Low implementation complexity |
| Security and compliance | 5% | Safe integration |
| Maintenance sustainability | 5% | Low maintenance burden |

## Provider-Value Ranking

| Rank | Provider | Score | Free Tier | Key Capability |
|---|---|---|---|---|
| 1 | **Google Gemini** | 4.5 | 1,500 req/min | Best free inference quota |
| 2 | **Cloudflare Workers AI** | 4.2 | 5,000 req/day | Reliable daily quota, batch API |
| 3 | **OpenRouter** | 4.0 | Free models | 640+ models, batch API |
| 4 | **GitHub Copilot** | 3.8 | OSS free | Free coding-agent with CLI |
| 5 | **JetBrains Junie** | 3.7 | Lite + BYOK | ACP protocol, Mellum self-hosting |
| 6 | **Kilo Code** | 3.5 | Zero markup | 500+ models, ACP harness |
| 7 | **GroqCloud** | 3.3 | Rate-limited | Fast inference, Llama models |
| 8 | **Kiro** | 3.2 | Free tier | ACP harness, free tier |
| 9 | **Hugging Face** | 3.0 | Rate-limited | 150K+ models |
| 10 | **Mistral AI** | 2.8 | €3 trial | Batch API, Agents API |
| 11 | **NVIDIA** | 2.5 | Trial credits | Various models |
| 12 | **Together AI** | 2.5 | $500 trial | Batch API, 200+ models |
| 13 | **Cline** | 2.3 | BYOK | Open-source harness |
| 14 | **OpenCode** | 2.2 | Self-hosted | HTTP/SSE harness |
| 15 | **Cursor** | 2.0 | Hobby tier | CLI harness |

## Implementation-Value Ranking

| Rank | Capability | Score | Reason |
|---|---|---|---|
| 1 | **Batch APIs** | 4.8 | 50% cost savings, 8 providers implemented |
| 2 | **Harness orchestration** | 4.5 | 22 adapters, unique value |
| 3 | **Server-side tools** | 4.0 | Extended capabilities beyond Advisor |
| 4 | **AI SDK compatibility** | 3.5 | React UI integration |
| 5 | **Sandbox isolation** | 3.5 | Execution security |
| 6 | **A2A protocol** | 3.0 | Cross-provider delegation |
| 7 | **macOS Keychain** | 2.5 | Platform-specific credential access |
| 8 | **Agent SDK wrappers** | 2.5 | Provider-native agent control |

## Recommendations

1. **Prioritize Google Gemini** — Best free inference tier, already in OMPv1
2. **Prioritize Cloudflare Workers AI** — Already implemented in extension, reliable free quota
3. **Prioritize OpenRouter** — Already implemented, free models available
4. **Consider GitHub Copilot Free** — Best free coding-agent for OSS
5. **Consider JetBrains Junie Lite** — Already implemented, BYOK + ACP

## Eligibility Gates

All providers passed these gates:
- ✅ Verified recurring free utility or BYOK model
- ✅ Official programmatic interface
- ✅ No local inference requirement
- ✅ No duplicate of adequate OMPv1 functionality
- ✅ Safe integration without credential reuse
