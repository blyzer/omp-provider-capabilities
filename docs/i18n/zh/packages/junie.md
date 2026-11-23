# @omp-provider-capabilities/junie

JetBrains Junie 提供商功能 for OMP：BYOK 支持、自托管模型、MCP 集成和 ACP 协议。

## 功能

- **BYOK 支持**: 为 9 个提供商自带密钥（Anthropic、OpenAI、Google、xAI、OpenRouter、GitHub Copilot、LiteLLM、Ollama、LM Studio）
- **Mellum 模型托管**: 自托管模型配置（Ollama、vLLM、Hugging Face）
- **MCP 集成**: 模型上下文协议用于工具共享
- **IDE 调试工具**: 原生 IDE 集成，支持调试功能
- **ACP 协议**: 代理客户端协议的联合维护者

## 安装

通过 OMP 插件管理器安装：

```sh
omp plugin install @omp-provider-capabilities/junie
```

从 GitHub 安装：

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/junie
```

链接本地 checkout：

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/junie
```

加载扩展源用于单次调用：

```sh
omp -e /path/to/omp-provider-capabilities/packages/junie/src/index.ts
```

## 许可证

MIT

