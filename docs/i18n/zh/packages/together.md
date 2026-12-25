# @omp-provider-capabilities/together

为 OMP 提供 Together AI 的批处理，可使用该平台上的众多开源模型。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `together_batch_submit` | 提交批次，每个批次只能使用一个模型 |
| `together_batch_job` | 列出任务、查看状态、读取结果或取消任务 |

包中还导出 `TogetherAgentSDK`，可在自己的代码中运行工具调用循环，默认模型为 `zai-org/GLM-5.3-Flash`。

## 配置

- **环境变量**：`TOGETHER_API_KEY`
- **设置**：`batch.enabled` 控制批处理工具。停用方法：运行 `omp plugin config set @omp-provider-capabilities/together batch.enabled false`，或使用插件设置界面，然后重启 OMP。如果是用 `scripts/install.sh` 安装的，请改为在 `~/.omp/agent/config.yml` 中设置 `ompProviderCapabilities: {together: {batch.enabled: false}}`。

## 注意事项

- 聊天模型使用批处理**没有折扣**，好处在于批处理有单独的速率限制。
- 任务（包括提示词和结果）保存在工作目录下的 `.batch-store.json` 中，请勿将其纳入版本控制。批次最长可能需要 24 小时，不要频繁轮询。

## 安装

```sh
omp plugin install @omp-provider-capabilities/together
```

[返回索引](../INDEX.md) · [英文 README](../../../../packages/together/README.md)
