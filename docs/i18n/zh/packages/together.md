# @omp-provider-capabilities/together

Together AI 提供商功能 for OMP：通过 OpenAI 兼容 API 批量执行。

## 功能

- **批量 API**: `/v1/batches` 50% 成本折扣（OpenAI 兼容）
- **模型聚合**: 访问广泛的开源模型

## 安装

通过 OMP 插件管理器安装：

```sh
omp plugin install @omp-provider-capabilities/together
```

从 GitHub 安装：

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/together
```

链接本地 checkout：

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/together
```

加载扩展源用于单次调用：

```sh
omp -e /path/to/omp-provider-capabilities/packages/together/src/index.ts
```

## 许可证

MIT

