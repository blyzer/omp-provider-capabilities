# @omp-provider-capabilities/openrouter

为 OMP 提供 OpenRouter 的批处理和服务器工具。通过 OpenRouter 可以访问 640 多个模型。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `openrouter_batch_submit` | 提交批次（折扣通常为 50%），每个批次只能使用一个模型 |
| `openrouter_batch_job` | 列出任务、查看状态、读取结果或取消任务 |
| `openrouter_server_side_call` | 通过 Responses API 使用服务器工具（测试版） |

`openrouter_server_side_call` 可启用 Advisor（`advisorModel`）、Subagent（`subagentModel`）、Fusion、Web Fetch、Image Generation、Shell 和 Web Search，全部默认关闭。执行命令和浏览网页时，建议优先使用 OMPv1 自带的 bash 和 web_search。

包中还导出 `OpenRouterAgentSDK`，可在自己的代码中运行工具调用循环。

## 配置

- **环境变量**：`OPENROUTER_API_KEY`
- **设置**：`batch.enabled` 控制批处理工具，`tools.enabled` 控制其余工具。停用方法：运行（例如） `omp plugin config set @omp-provider-capabilities/openrouter batch.enabled false`，或使用插件设置界面，然后重启 OMP。如果是用 `scripts/install.sh` 安装的，请改为在 `~/.omp/agent/config.yml` 中设置 `ompProviderCapabilities: {openrouter: {batch.enabled: false}}`。

## 注意事项

- 所选模型必须有批处理版本；取消功能由 OpenRouter 按组织开通。
- 如果批次不是由 OpenAI 执行的，取消后会丢失已完成的结果，而这些结果**仍会计费**。
- Fusion 会调用一组模型，其中每个模型都会计费。
- 任务（包括提示词和结果）保存在工作目录下的 `.batch-store.json` 中，请勿将其纳入版本控制。批次最长可能需要 24 小时，不要频繁轮询。

## 安装

```sh
omp plugin install @omp-provider-capabilities/openrouter
```

[返回索引](../INDEX.md) · [英文 README](../../../../packages/openrouter/README.md)
