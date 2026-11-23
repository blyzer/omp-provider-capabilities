# @omp-provider-capabilities/cloudflare

Cloudflare Workers AI 提供商功能 for OMP：通过基于队列的 API 异步批量执行。

## 功能

- **异步批量 API**: 基于队列的异步执行（`queueRequest: true` + 轮询）
- **Workers AI**: Cloudflare 边缘网络上的 Serverless 模型推理
- **AI Gateway**: 通过 Cloudflare AI Gateway 访问 129+ 模型

## 安装

通过 OMP 插件管理器安装：

```sh
omp plugin install @omp-provider-capabilities/cloudflare
```

从 GitHub 安装：

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/cloudflare
```

链接本地 checkout：

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/cloudflare
```

加载扩展源用于单次调用：

```sh
omp -e /path/to/omp-provider-capabilities/packages/cloudflare/src/index.ts
```

## 许可证

MIT

