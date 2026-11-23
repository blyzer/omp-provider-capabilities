# @omp-provider-capabilities/keychain

macOS Keychain credential adapter for OMP provider capabilities.

## Features

- **Swift Security.framework**: Native macOS Keychain access via Swift
- **Security CLI Fallback**: Automatic fallback to `security` command-line tool
- **Pluggable Integration**: Works with `@omp-provider-capabilities/core` credential resolver

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/keychain
```

Install from GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/keychain
```

Link a local checkout:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/keychain
```

Load the extension source for one invocation:

```sh
omp -e /path/to/omp-provider-capabilities/packages/keychain/src/index.ts
```

## License

MIT
