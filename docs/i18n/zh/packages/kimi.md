# @omp-provider-capabilities/kimi

Kimi Code harness 适配器（CLI + ACP）和 Kimi 模型（K2、K2.7-Code）

## 功能

- Kimi Code harness（CLI + ACP）
- Kimi 模型元数据
- 会话恢复

## 安装

通过 OMP 插件管理器安装：

```sh
omp plugin install @omp-provider-capabilities/kimi
```

从 GitHub 安装：

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/kimi
```

链接本地 checkout：

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/kimi
```

加载扩展源用于单次调用：

```sh
omp -e /path/to/omp-provider-capabilities/packages/kimi/src/index.ts
```

## 许可证

MIT

