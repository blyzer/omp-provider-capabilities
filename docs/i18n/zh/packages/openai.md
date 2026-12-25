# @omp-provider-capabilities/openai

为 OMP 提供 OpenAI 的批处理、服务器端工具和 Agent SDK 封装。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `openai_batch_submit` | 提交批次（折扣 50%），每个批次只能使用一个模型 |
| `openai_batch_job` | 列出任务、查看状态、读取结果或取消任务 |
| `openai_server_side_call` | 通过 Responses API 使用托管工具 |

`openai_server_side_call` 默认启用 Code Interpreter。File Search（需要 `vectorStoreIds`）、Image Generation、远程 MCP、托管 Shell 和 Web Search 需要逐项开启。执行命令和浏览网页时，建议优先使用 OMPv1 自带的 bash 和 web_search。

包中还导出 `OpenAIAgentSDK`，可在自己的代码中通过 Responses API 运行工具调用循环，默认模型为 `gpt-6.1-sol`。它始终使用传给构造函数的密钥直接调用 API，不需要安装 `@openai/agents` 或其他可选依赖。

## 配置

- **环境变量**：`OPENAI_API_KEY`
- **设置**：`batch.enabled` 控制批处理工具，`tools.enabled` 控制其余工具。停用方法：运行（例如） `omp plugin config set @omp-provider-capabilities/openai batch.enabled false`，或使用插件设置界面，然后重启 OMP。如果是用 `scripts/install.sh` 安装的，请改为在 `~/.omp/agent/config.yml` 中设置 `ompProviderCapabilities: {openai: {batch.enabled: false}}`。

## 注意事项

- 远程 MCP 工具运行时**不会请求批准**，因此只应列出你信任的服务器。可以用 `allowedTools` 限制可用工具。
- 任务（包括提示词和结果）保存在工作目录下的 `.batch-store.json` 中，请勿将其纳入版本控制。批次最长可能需要 24 小时，不要频繁轮询。
- 要启动 Codex 会话，请使用 [codex](codex.md)。

## 安装

```sh
omp plugin install @omp-provider-capabilities/openai
```

[返回索引](../INDEX.md) · [英文 README](../../../../packages/openai/README.md)
