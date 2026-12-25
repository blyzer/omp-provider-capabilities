# @omp-provider-capabilities/mistral

为 OMP 提供 Mistral 的批处理和 Conversations API 工具。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `mistral_batch_submit` | 提交批次（折扣 50%），每个批次只能使用一个模型 |
| `mistral_batch_job` | 列出任务、查看状态、读取结果或取消任务 |
| `mistral_agent_call` | 通过 Conversations API 使用内置工具；Mistral 不会存储这些调用 |

`mistral_agent_call` 默认启用 Code Interpreter。Image Generation、Document Library（`libraryIds`）、Connectors（`connectorIds`）和 Web Search 需要逐项开启。Connectors 取代了旧的 `mcp` 参数。浏览网页时，建议优先使用 OMPv1 自带的 web_search。

包中还导出 `MistralAgentSDK`，可在自己的代码中通过 Chat Completions 运行工具调用循环，默认模型为 `mistral-large-latest`。

## 配置

- **环境变量**：`MISTRAL_API_KEY`
- **设置**：`batch.enabled` 控制批处理工具，`tools.enabled` 控制其余工具。停用方法：运行（例如） `omp plugin config set @omp-provider-capabilities/mistral batch.enabled false`，或使用插件设置界面，然后重启 OMP。如果是用 `scripts/install.sh` 安装的，请改为在 `~/.omp/agent/config.yml` 中设置 `ompProviderCapabilities: {mistral: {batch.enabled: false}}`。

## 注意事项

- 任务（包括提示词和结果）保存在工作目录下的 `.batch-store.json` 中，请勿将其纳入版本控制。批次最长可能需要 24 小时，不要频繁轮询。
- Vibe 编码代理（`vibe-acp`）在单独的包 [mistral-vibe](mistral-vibe.md) 中。

## 安装

```sh
omp plugin install @omp-provider-capabilities/mistral
```

[返回索引](../INDEX.md) · [英文 README](../../../../packages/mistral/README.md)
