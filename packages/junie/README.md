# @omp-provider-capabilities/junie

JetBrains Junie provider features for OMP: BYOK support, self-hosted models, MCP integration, and ACP protocol.

## Features

- **BYOK Support**: Bring Your Own Key for 9 providers (Anthropic, OpenAI, Google, xAI, OpenRouter, GitHub Copilot, LiteLLM, Ollama, LM Studio)
- **Mellum Model Hosting**: Self-hosted model configuration (Ollama, vLLM, Hugging Face)
- **MCP Integration**: Model Context Protocol for tool sharing
- **IDE Debugger Tools**: Native IDE integration with debugger capabilities
- **ACP Protocol**: Co-lead maintainer of Agent Client Protocol

## Installation

```bash
npm install @omp-provider-capabilities/junie @omp-provider-capabilities/core
```

## Usage

```typescript
import { JunieProvider } from "@omp-provider-capabilities/junie";

// Configure BYOK provider
const provider = new JunieProvider({
  provider: "anthropic",
  apiKey: process.env.ANTHROPIC_API_KEY
});

// Or use self-hosted model via Mellum
const selfHosted = new JunieProvider({
  provider: "ollama",
  endpoint: "http://localhost:11434"
});
```

## Supported BYOK Providers

- Anthropic, OpenAI, Google, xAI, OpenRouter, GitHub Copilot, LiteLLM, Ollama, LM Studio

## Self-Hosted Models

- **Ollama**: Local model serving
- **vLLM**: High-throughput serving
- **Hugging Face**: Model hub integration
