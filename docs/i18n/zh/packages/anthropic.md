# @omp-provider-capabilities/anthropic

Anthropic 提供商功能 for OMP：批量执行、直接 HTTP 工具和 Agent SDK 包装器。

## 功能

- **批量 API**: `/v1/message_batches` 50% 成本折扣
- **直接 HTTP 工具**: Advisor Tool、Tool Search、Programmatic Tools
- **Agent SDK**: 包装 `@anthropic-ai/claude-agent-sdk`，支持直接 HTTP 回退

## 安装

通过 OMP 插件管理器安装：

```sh
omp plugin install @omp-provider-capabilities/anthropic
```

从 GitHub 安装：

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/anthropic
```

链接本地 checkout：

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/anthropic
```

加载扩展源用于单次调用：

```sh
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

## 许可证

MIT

