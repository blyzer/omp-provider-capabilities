# @omp-provider-capabilities/keychain

macOS Keychain credential adapter for OMP provider capabilities.

## Features

- **Swift Security.framework**: Native macOS Keychain access via Swift
- **Security CLI Fallback**: Automatic fallback to `security` command-line tool
- **Pluggable Integration**: Works with `@omp-provider-capabilities/core` credential resolver

## Installation

```bash
npm install @omp-provider-capabilities/keychain @omp-provider-capabilities/core
```

## Usage

```typescript
import { KeychainCredentialAdapter } from "@omp-provider-capabilities/keychain";
import { CredentialResolver } from "@omp-provider-capabilities/core";

const keychain = new KeychainCredentialAdapter();

// Register with core resolver
const resolver = new CredentialResolver();
resolver.registerAdapter(keychain);

// Resolve credentials from Keychain
const creds = await resolver.resolve("anthropic");
```

## Requirements

- macOS only
- Swift 5.0+ or `security` CLI tool
