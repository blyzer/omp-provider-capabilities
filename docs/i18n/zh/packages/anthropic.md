# @omp-provider-capabilities/anthropic

为 OMPv1 提供 Anthropic 的**批处理**和**厂商服务器端工具**，通过 HTTP 直接调用。它不替代 OMPv1 的 Watchdog Advisor、模型目录的流式传输或聊天提示词缓存。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `anthropic_batch_submit` | 通过 Message Batches API 提交批次（折扣 50%） |
| `anthropic_batch_job` | 列出任务、查看状态、读取结果或取消任务 |
| `anthropic_advisor_call` | 调用 Advisor Tool（`advisor_20260301`），让执行模型在回合中咨询更强的模型。它**不是** Watchdog Advisor |
| `anthropic_tool_search_call` | Tool Search：传入你的 `tools`，它们会以延迟加载的方式发送 |
| `anthropic_programmatic_call` | Programmatic Tool Calling：传入你的 `tools`，由 Claude 在代码执行环境中调用 |

后三个工具返回原始响应；扩展不会执行你传入的工具。

包中还导出 `AnthropicAgentSDK`，可在自己的代码中运行代理循环。传入自定义工具或历史记录时，它使用 Messages API；否则，如果已安装可选的 `@anthropic-ai/claude-agent-sdk`，则使用该 SDK，它自带 Read、Bash 等在本机运行的工具。

## 配置

- **环境变量**：`ANTHROPIC_API_KEY`
- **默认值**：advisor 模型为 `claude-opus-5-6`（执行模型为 Fable/Mythos 5.1+ 时为 `claude-fable-5-2`），代理模型为 `claude-opus-5-6`，`maxTokens` 为 16000。可选参数 `effort` 对应 `output_config.effort`
- **设置**：`batch.enabled` 控制批处理工具，`tools.enabled` 控制其余工具。停用方法：运行（例如） `omp plugin config set @omp-provider-capabilities/anthropic batch.enabled false`，或使用插件设置界面，然后重启 OMP。如果是用 `scripts/install.sh` 安装的，请改为在 `~/.omp/agent/config.yml` 中设置 `ompProviderCapabilities: {anthropic: {batch.enabled: false}}`。

## 注意事项

- Opus 5.6 和 Fable 要求数据保留 30 天。如果启用了零数据保留，请传入 `advisorModel: "claude-opus-5-5"`。
- 任务（包括提示词和结果）保存在工作目录下的 `.batch-store.json` 中，请勿将其纳入版本控制。批次最长可能需要 24 小时，不要频繁轮询。
- 要启动 Claude Code 会话，请使用 [claude-code](claude-code.md)。

## 安装

```sh
omp plugin install @omp-provider-capabilities/anthropic
```

[返回索引](../INDEX.md) · [英文 README](../../../../packages/anthropic/README.md)
