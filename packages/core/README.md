# @omp-provider-capabilities/core

Shared infrastructure for OMP provider capabilities.

## Features

- **Batch Execution**: State machine, persistence, eligibility evaluation, OpenAI-compatible batch client
- **Credential Resolution**: Pluggable credential adapters (env vars, OMP stored credentials, macOS Keychain)
- **Capability Registry**: Provider capability metadata and discovery
- **A2A Protocol**: Cross-provider agent delegation (Linux Foundation Agent-to-Agent v1.0)
- **ACP**: Agent Client Protocol for IDE-agent communication (JSON-RPC 2.0)
- **MCP**: Model Context Protocol client for tool sharing between agents
- **Agent SDK**: Unified wrapper for provider-native agent frameworks
- **Beta Features**: Provider beta configuration management

## Installation

```bash
npm install @omp-provider-capabilities/core
```

## Usage

```typescript
import { BatchStateMachine, CredentialResolver, CapabilityRegistry } from "@omp-provider-capabilities/core";

// Batch execution
const batch = new BatchStateMachine({ provider: "anthropic" });

// Credential resolution
const resolver = new CredentialResolver();
const creds = await resolver.resolve("anthropic");

// Capability registry
const registry = new CapabilityRegistry();
const caps = registry.getCapabilities("anthropic");
```

## Related Packages

- `@omp-provider-capabilities/harness` — Multi-harness orchestration with 21 adapters
- `@omp-provider-capabilities/keychain` — macOS Keychain credential adapter
- `@omp-provider-capabilities/anthropic` — Anthropic provider features
- `@omp-provider-capabilities/openai` — OpenAI provider features
