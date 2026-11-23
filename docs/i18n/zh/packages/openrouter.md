# @omp-provider-capabilities/openrouter

OpenRouter 提供商功能 for OMP：批量执行和服务端工具。

## 功能

- **批量 API**: `/v1/batches` 50% 成本折扣（OpenAI 兼容，多端点）
- **服务端工具**: Shell、Web Search（beta）
- **640+ 模型**: 通过 OpenRouter 访问广泛模型

## 安装

通过 OMP 插件管理器安装：

```sh
omp plugin install @omp-provider-capabilities/openrouter
```

从 GitHub 安装：

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/openrouter
```

链接本地 checkout：

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/openrouter
```

加载扩展源用于单次调用：

```sh
omp -e /path/to/omp-provider-capabilities/packages/openrouter/src/index.ts
```

## 许可证

MIT

