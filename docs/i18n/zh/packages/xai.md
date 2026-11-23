# @omp-provider-capabilities/xai

xAI 提供商功能 for OMP：批量执行、智能体工具和 Agent SDK 包装器。

## 功能

- **批量 API**: `/v1/batches` 20% 成本折扣（OpenAI 兼容）
- **智能体工具**: Web Search、X Search、Code Execution、Collections Search
- **Agent SDK**: 包装 `@xai-official/sdk`，支持直接 HTTP 回退

## 安装

通过 OMP 插件管理器安装：

```sh
omp plugin install @omp-provider-capabilities/xai
```

从 GitHub 安装：

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/xai
```

链接本地 checkout：

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/xai
```

加载扩展源用于单次调用：

```sh
omp -e /path/to/omp-provider-capabilities/packages/xai/src/index.ts
```

## 许可证

MIT

