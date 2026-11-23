# @omp-provider-capabilities/devin

Devin AI harness 适配器（ACP + REST）和 SWE 模型（SWE-2、SWE-1.7、Kevin-32B）

## 功能

- Devin AI harness（ACP + REST 回退）
- SWE 模型元数据
- 会话恢复

## 安装

通过 OMP 插件管理器安装：

```sh
omp plugin install @omp-provider-capabilities/devin
```

从 GitHub 安装：

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/devin
```

链接本地 checkout：

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/devin
```

加载扩展源用于单次调用：

```sh
omp -e /path/to/omp-provider-capabilities/packages/devin/src/index.ts
```

## 许可证

MIT

