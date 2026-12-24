# @omp-provider-capabilities/junie

JetBrains Junie provider extension: Agent SDK wrapper with BYOK support and Mellum model hosting.

OMPv1 already handles Junie API streaming natively. This package provides only the Agent SDK wrapper for programmatic agent loops.

Junie has no public chat API, so `JunieAgentSDK` is unavailable and returns an error that says so.

## Features

- **`junie_capabilities` tool**: reports what Junie supports
- **BYOK Support**: Bring Your Own Key for 9 providers (Anthropic, OpenAI, Google, xAI, OpenRouter, GitHub Copilot, LiteLLM, Ollama, LM Studio)
- **Mellum Model Hosting**: Self-hosted model configuration (Ollama, vLLM, Hugging Face)

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/junie
```

Install from GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/junie
```

Link a local checkout:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/junie
```

Load the extension source for one invocation:

```sh
omp -e /path/to/omp-provider-capabilities/packages/junie/src/index.ts
```

## License

MIT
