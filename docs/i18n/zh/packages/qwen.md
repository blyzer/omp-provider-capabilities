# @omp-provider-capabilities/qwen

Qwen（Alibaba/Dashscope）提供商功能 for OMP：通过 OpenAI 兼容 API 批量执行。

## 功能

- **批量 API**: `/v1/batches` 50% 成本折扣（OpenAI 兼容）
- **256K 上下文**: 扩展上下文窗口用于批量任务
- **Dashscope 集成**: 原生支持 Alibaba Cloud 的 Dashscope 平台

## 安装

通过 OMP 插件管理器安装：

```sh
omp plugin install @omp-provider-capabilities/qwen
```

从 GitHub 安装：

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/qwen
```

链接本地 checkout：

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/qwen
```

加载扩展源用于单次调用：

```sh
omp -e /path/to/omp-provider-capabilities/packages/qwen/src/index.ts
```

## 许可证

MIT

