# OMPv1 Provider Capabilities & Batch Execution Extension

A working OMPv1 (TypeScript) extension providing:

1. **Provider capability registry** — Tracks 14+ providers with batch support, features, and model eligibility
2. **Anthropic Message Batches API** — Full HTTP client with durable state, polling, and result collection
3. **OpenAI Batch API** — Full HTTP client with durable state, polling, and result collection
4. **Credential resolution** — Multi-source resolver (env vars, OMP stored) with safe secret handling
5. **Beta features registry** — Advisor, Tool Search, Programmatic Tools tracking
6. **Batch eligibility evaluator** — Deterministic validation before submission
7. **Commands and tools** — `/batch`, `/provider-capabilities` slash commands + LLM-callable tools

## Installation

Copy `src/index.ts` to `~/.omp/agent/extensions/` or your project's `.omp/extensions/`.

## Tools

- `batch_submit` — Submit a batch of requests to Anthropic or OpenAI
- `batch_list` — List all batch jobs
- `batch_status` — Get status of a specific batch job
- `batch_collect` — Collect results from a completed batch
- `batch_cancel` — Cancel a running batch job
- `provider_info` — Get provider capabilities and feature info

## Commands

- `/batch list` — List all batch jobs
- `/batch status <id>` — Show job status
- `/batch cancel <id>` — Cancel a job
- `/provider-capabilities` — Show provider capability matrix

## Architecture

```
src/
├── index.ts                    # Extension entry point
├── providers/
│   └── capabilities.ts         # Provider capability registry (14 providers)
├── batch/
│   ├── state-machine.ts        # Batch job states and transitions
│   ├── persistence.ts          # Durable JSON persistence
│   ├── eligibility.ts          # Deterministic eligibility evaluator
│   ├── anthropic.ts            # Anthropic Message Batches HTTP client
│   └── openai.ts               # OpenAI Batch API HTTP client
├── credentials/
│   └── resolver.ts             # Multi-source credential resolver
├── features/
│   └── beta-features.ts        # Beta features registry (Advisor, Tool Search)
└── commands/
    ├── batch-tools.ts          # LLM-callable batch tools
    ├── provider-tools.ts       # LLM-callable provider info tool
    └── commands.ts             # Slash commands
```

## Provider Coverage

| Provider | Batch API | OpenAI Compatible | Auth |
|---|---|---|---|
| Anthropic | ✓ Message Batches | ✗ | API Key |
| OpenAI | ✓ Batch API | ✓ | API Key |
| Google Gemini | ✗ | ✗ | API Key, OAuth |
| Groq | ✗ | ✓ | API Key |
| xAI/Grok | ✗ | ✓ | API Key |
| OpenRouter | ✗ | ✓ | API Key |
| Mistral | ✗ | ✓ | API Key |
| Together AI | ✗ | ✓ | API Key |
| Azure OpenAI | ✗ | ✓ | API Key, OAuth |
| Amazon Bedrock | ✗ | ✗ | AWS Credentials |
| Fireworks AI | ✗ | ✓ | API Key |
| Cerebras | ✗ | ✓ | API Key |
| Cohere | ✗ | ✗ | API Key |
| DeepInfra | ✗ | ✓ | API Key |

## Native Limitations

The following capabilities require native OMP changes (see RFCs):

- **Anthropic Advisor Tool** — Requires custom header injection + server-side tool support
- **Anthropic Tool Search** — Requires server-side tool definitions in request body
- **Programmatic Tool Calling** — Requires server-side tool support
- **Credential profiles** — Requires profile-based credential selection API
- **Keychain access** — Requires keychain API in ExtensionAPI
- **Settings registration** — Requires extension settings schema API

## Tests

```bash
bun install
bun test
```

**Results:** 54 tests across 5 files, all passing. Tests run without real API credentials using pure-data modules.

- `capabilities.test.ts` — Provider registry, batch eligibility, model compatibility
- `batch.test.ts` — State machine transitions, persistence CRUD, status counts
- `credentials.test.ts` — Env var resolution, OAuth detection, secret safety
- `eligibility.test.ts` — Batch eligibility evaluation, deadline/budget warnings
- `beta-features.test.ts` — Feature registry, enable/disable, native change requirements

## RFCs

- [RFC A: Unified Extension Configuration and Credential Resolution](docs/research/provider-capabilities/RFC_A_Unified_Configuration.md) — Settings schema registration, credential profiles, Keychain API, settings change notifications.
- [RFC B: Native Batch API and Request/Response Transformation](docs/research/provider-capabilities/RFC_B_Native_Batch_API.md) — Request header injection, body mutation, response interception, server-side tools, native batch execution.

Both RFCs are independent and can be reviewed and implemented separately.

## Capability Matrix

A full capability matrix analyzing all 14 providers against OMPv1's extension API is available at [CAPABILITY_MATRIX.md](docs/research/provider-capabilities/CAPABILITY_MATRIX.md).

## License

Same as OMPv1.
