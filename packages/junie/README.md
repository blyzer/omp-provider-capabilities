# @omp-provider-capabilities/junie

JetBrains Junie provider features for OMP: BYOK support, self-hosted models, MCP integration, and ACP protocol.

## Features

- **BYOK Support**: Bring Your Own Key for 9 providers (Anthropic, OpenAI, Google, xAI, OpenRouter, GitHub Copilot, LiteLLM, Ollama, LM Studio)
- **Mellum Model Hosting**: Self-hosted model configuration (Ollama, vLLM, Hugging Face)
- **MCP Integration**: Model Context Protocol for tool sharing
- **IDE Debugger Tools**: Native IDE integration with debugger capabilities
- **ACP Protocol**: Co-lead maintainer of Agent Client Protocol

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
