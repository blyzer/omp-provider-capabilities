# @omp-provider-capabilities/junie

提供 JetBrains Junie 的能力信息，以及自行托管 Mellum 模型所需的配置。OMPv1 已原生支持 Junie 的流式传输。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `junie_capabilities` | 返回 Junie 的能力信息（BYOK、Mellum、MCP、ACP） |

## 主要导出

- `getJunieCapabilities()`：能力信息，包括支持自带密钥（BYOK）的 9 个提供商：Anthropic、OpenAI、Google、xAI、OpenRouter、GitHub Copilot、LiteLLM、Ollama 和 LM Studio
- `getMellumHostingConfig(modelId)`：通过 Ollama、vLLM 或 Hugging Face 托管 Mellum 模型的命令、上下文窗口和显存要求
- `MELLUM_MODELS`、`isMellumModel()`、`getJunieAuthUrl()`
- `JUNIE_ENV_VARS`：Junie 自身使用的环境变量名，例如 `JUNIE_API_KEY` 和 `JUNIE_MODEL`。本包只列出名称，不读取它们的值

## 限制

- Junie 没有公开的聊天 API，因此 `JunieAgentSDK` **不可用**：`run()` 返回说明原因的错误，不会发送任何请求。
- `package.json` 声明了设置 `agentSdk.enabled`，默认值为 `true`。目前包内代码不读取它，因此改为 `false` 不会停用相应功能。

## 安装

```sh
omp plugin install @omp-provider-capabilities/junie
```

该包不在 marketplace 目录中，`scripts/install.sh` 也不会安装它。

[返回索引](../INDEX.md) · [英文 README](../../../../packages/junie/README.md)
