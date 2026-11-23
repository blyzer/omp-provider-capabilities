# @omp-provider-capabilities/keychain

macOS Keychain 凭证适配器，用于 OMP 提供商功能。

## 功能

- **Swift Security.framework**: 通过 Swift 原生访问 macOS Keychain
- **Security CLI 回退**: 自动回退到 `security` 命令行工具
- **可插拔集成**: 与 `@omp-provider-capabilities/core` 凭证解析器配合使用

## 安装

通过 OMP 插件管理器安装：

```sh
omp plugin install @omp-provider-capabilities/keychain
```

从 GitHub 安装：

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/keychain
```

链接本地 checkout：

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/keychain
```

加载扩展源用于单次调用：

```sh
omp -e /path/to/omp-provider-capabilities/packages/keychain/src/index.ts
```

## 许可证

MIT

