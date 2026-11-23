# @omp-provider-capabilities/deepseek

DeepSeek DSH harness 适配器和 DeepSeek 模型（V3、R1、V4-Pro）

## 功能

- DSH harness 适配器（ACP + headless）
- DeepSeek 模型元数据
- 批量 API 支持

## 安装

通过 OMP 插件管理器安装：

```sh
omp plugin install @omp-provider-capabilities/deepseek
```

从 GitHub 安装：

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/deepseek
```

链接本地 checkout：

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/deepseek
```

加载扩展源用于单次调用：

```sh
omp -e /path/to/omp-provider-capabilities/packages/deepseek/src/index.ts
```

## 许可证

MIT

