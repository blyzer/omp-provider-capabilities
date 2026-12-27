# @omp-provider-capabilities/google

导出 `GoogleAgentSDK`，供你在自己的代码中用 Gemini 模型运行多轮工具调用循环。它始终使用你传入的密钥直接调用 Gemini API，不需要安装 `@google/adk` 或其他可选依赖。

OMPv1 已在模型目录中收录 Gemini 并支持流式传输，在 OMP 中聊天不需要本包。

## 使用方法

- API 密钥通过构造函数传入：`new GoogleAgentSDK(apiKey)`。该类不读取环境变量。
- 通过 `model` 指定模型；留空时使用 `gemini-flash-latest`。
- 运行结果中的 `result.history` 可以传给下一次运行。

## 限制

- 本包不注册任何 OMP 工具。
- 要在 OMP 中通过 Google ADK 运行会话，请安装 [google-adk](google-adk.md)。Google Antigravity 由 OMPv1 原生支持。

## 安装

```sh
omp plugin install @omp-provider-capabilities/google
```

该包不在 marketplace 目录中，`scripts/install.sh` 也不会安装它。

## Gemini API CLI

Google 的 [Gemini API CLI](https://github.com/google-gemini/gemini-api-cli)（`gemini-api`）为代理提供 shell 命令，可用于生成音乐和视频、分析文件和 YouTube 视频、转写音频以及运行 Deep Research。它不需要本包，也不需要适配器：OMPv1 可以通过 Google 提供的技能（skill）使用它。请[安装该 CLI](https://github.com/google-gemini/gemini-api-cli#installation)，将 `GEMINI_API_KEY` 设置为从 [Google AI Studio](https://aistudio.google.com/api-keys) 获取的密钥（该 CLI 不读取 `GOOGLE_API_KEY`），用以下命令添加该技能，然后重启 OMP：

```sh
npx skills add google-gemini/gemini-skills --skill gemini-api-cli -g
```

该 CLI 处于测试阶段（beta），其大多数默认模型需要付费密钥。

[返回索引](../INDEX.md) · [英文 README](../../../../packages/google/README.md)
