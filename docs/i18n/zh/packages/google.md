# @omp-provider-capabilities/google

导出 `GoogleAgentSDK`，供你在自己的代码中用 Gemini 模型运行多轮工具调用循环。它始终使用你传入的密钥直接调用 Gemini API，不需要安装 `@google/adk` 或其他可选依赖。

OMPv1 已在模型目录中收录 Gemini 并支持流式传输，在 OMP 中聊天不需要本包。

## 使用方法

- API 密钥通过构造函数传入：`new GoogleAgentSDK(apiKey)`。该类不读取环境变量。
- 通过 `model` 指定模型；留空时使用 `gemini-flash-latest`。
- 运行结果中的 `result.history` 可以传给下一次运行。
- `package.json` 声明了设置 `agentSdk.enabled`，默认值为 `true`。目前包内代码不读取它，因此改为 `false` 不会停用相应功能。

## 限制

- 本包不注册任何 OMP 工具。
- 要在 OMP 中通过 Google ADK 运行会话，请安装 [google-adk](google-adk.md)。Google Antigravity 由 OMPv1 原生支持。

## 安装

```sh
omp plugin install @omp-provider-capabilities/google
```

该包不在 marketplace 目录中，`scripts/install.sh` 也不会安装它。

[返回索引](../INDEX.md) · [英文 README](../../../../packages/google/README.md)
