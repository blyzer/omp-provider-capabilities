# @omp-provider-capabilities/core

OMP 提供商功能的共享基础设施。

## 功能

- **批量执行**: 状态机、持久化、资格评估、OpenAI 兼容客户端
- **凭证解析**: 可插拔凭证适配器（环境变量、OMP 存储凭证、macOS Keychain）
- **能力注册表**: 提供商能力元数据和发现
- **A2A 协议**: 跨提供商代理委托（Linux Foundation Agent-to-Agent v1.0）
- **ACP**: 代理客户端协议，用于 IDE-代理通信（JSON-RPC 2.0）
- **MCP**: 模型上下文协议客户端，用于代理间工具共享
- **Agent SDK**: 统一包装器，支持提供商原生代理框架
- **Beta 功能**: 提供商 Beta 配置管理

## 安装

通过 OMP 插件管理器安装：

```sh
omp plugin install @omp-provider-capabilities/core
```

从 GitHub 安装：

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/core
```

链接本地 checkout：

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/core
```

加载扩展源用于单次调用：

```sh
omp -e /path/to/omp-provider-capabilities/packages/core/src/index.ts
```

## 许可证

MIT

