# @omp-provider-capabilities/mistral

Mistral 提供商功能 for OMP：批量执行、Agents API 和 Agent SDK 包装器。

## 功能

- **批量 API**: `/v1/batches` 50% 成本折扣（OpenAI 兼容）
- **Agents API**: Code Execution、Web Search、Image Generation、MCP 集成
- **Agent SDK**: 包装 `@mistralai/mistralai`，支持直接 HTTP 回退

## 安装

通过 OMP 插件管理器安装：

```sh
omp plugin install @omp-provider-capabilities/mistral
```

从 GitHub 安装：

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/mistral
```

链接本地 checkout：

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/mistral
```

加载扩展源用于单次调用：

```sh
omp -e /path/to/omp-provider-capabilities/packages/mistral/src/index.ts
```

## 许可证

MIT

