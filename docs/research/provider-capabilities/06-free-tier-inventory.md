# Free-Tier Inventory

## Verified Free Entitlements

| Provider | Entitlement Type | Quota | Renewal | Models | Programmatic | Orchestration | Confidence |
|---|---|---|---|---|---|---|---|
| **Google Gemini API** | `recurring_inference_api` | 1,500 req/min | Monthly | Gemini 2.0 Flash, 2.5 Pro | ✅ | ❌ | High |
| **GroqCloud** | `recurring_inference_api` | Rate-limited | Monthly | Llama 3.x, Mixtral | ✅ | ❌ | High |
| **Cloudflare Workers AI** | `recurring_inference_api` | 5,000 req/day | Daily | 129+ via AI Gateway | ✅ | ❌ | High |
| **OpenRouter** | `free_developer_plan` | Varies by model | N/A | Free models available | ✅ | ❌ | High |
| **Mistral AI** | `trial_credit` | €3 credits | One-time | Mistral Small, Large | ✅ | ❌ | Medium |
| **NVIDIA API Catalog** | `trial_credit` | Varies | One-time | Various | ✅ | ❌ | Medium |
| **Hugging Face** | `recurring_inference_api` | Rate-limited | Monthly | Serverless models | ✅ | ❌ | High |
| **Together AI** | `trial_credit` | $500 credits | One-time | 200+ open-source | ✅ | ❌ | Medium |
| **GitHub Copilot** | `free_developer_plan` | Open-source repos | N/A | Various | ✅ | ✅ CLI | High |
| **JetBrains Junie** | `free_developer_plan` | Lite tier | N/A | Various | ✅ | ✅ ACP | High |
| **Kilo Code** | `free_developer_plan` | 500+ models, zero markup | N/A | 500+ models | ✅ | ✅ ACP | High |
| **Kiro** | `free_developer_plan` | Free tier | N/A | Various | ✅ | ✅ ACP | High |
| **Cline** | `byok_only` | N/A | N/A | Any provider | ✅ | ✅ CLI | High |
| **OpenCode** | `free_developer_plan` | Self-hosted | N/A | Any provider | ✅ | ✅ HTTP | High |
| **Devin** | `paid_only` | N/A | N/A | SWE-2, Kevin-32B | ✅ | ✅ ACP | High |
| **Meta Muse** | `byok_only` | N/A | N/A | Muse Spark, Wonder, Ember | ✅ | ✅ CLI | High |

## Not Suitable for Agentic Use

| Provider | Reason |
|---|---|
| **Cohere** | Evaluation-only API, no agentic use |
| **SambaNova** | Paid-only, no free tier |
| **Cerebras** | Paid-only, no free tier |
| **SiliconFlow** | Unclear free tier terms |
| **DeepInfra** | Trial credits only |
| **Novita AI** | Paid-only |
| **Chutes** | Paid-only |
| **Baseten** | Paid-only |

## Coding-Agent Free Plans

| Harness | Free Tier | External Orchestration | Notes |
|---|---|---|---|
| **GitHub Copilot** | ✅ Open-source repos | ✅ CLI | Free for verified OSS contributors |
| **JetBrains Junie** | ✅ Lite tier | ✅ ACP | BYOK support, Mellum self-hosting |
| **Kiro** | ✅ Free tier | ✅ ACP | Full ACP support |
| **Kilo Code** | ✅ Zero markup | ✅ ACP | Gateway harness, 500+ models |
| **Cline** | ✅ BYOK | ✅ CLI | Open-source, bring your own key |
| **OpenCode** | ✅ Self-hosted | ✅ HTTP | Open-source, self-hosted |
| **Cursor** | ⚠️ Hobby tier | ✅ CLI | `cursor-agent` npm package |
| **Claude Code** | ❌ Paid | ✅ CLI | Requires subscription or API key |
| **Codex** | ❌ Paid | ✅ HTTP | Requires API key |
| **Devin** | ❌ Paid | ✅ ACP | Cloud-only, requires account |

## Key Findings

1. **Google Gemini** offers the most generous free inference tier (1,500 req/min)
2. **Cloudflare Workers AI** has reliable daily free quota (5,000 req/day)
3. **OpenRouter** provides free models but with rate limits
4. **GitHub Copilot Free** is the best free coding-agent for open-source work
5. **JetBrains Junie Lite** offers free BYOK with ACP protocol
6. **Kilo Code** provides zero-markup access to 500+ models
7. **Cline** and **OpenCode** are fully open-source with BYOK model

## Verification Dates

- Google Gemini: Verified Nov 2025
- Cloudflare Workers AI: Verified Nov 2025
- OpenRouter: Verified Nov 2025
- GitHub Copilot: Verified Nov 2025
- JetBrains Junie: Verified Nov 2025
- Kilo Code: Verified Nov 2025
