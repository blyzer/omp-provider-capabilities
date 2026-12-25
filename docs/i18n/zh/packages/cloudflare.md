# @omp-provider-capabilities/cloudflare

通过 Cloudflare Workers AI 基于队列的 API，为 OMP 提供异步批处理。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `cloudflare_batch_submit` | 将批次加入队列，每个批次只能使用一个模型 |
| `cloudflare_batch_job` | 列出任务、查看状态或读取结果 |

包中还导出 `CloudflareAgentSDK`，可在自己的代码中运行工具调用循环，默认模型为 `@cf/meta/llama-3.3-70b-instruct-fp8-fast`。

## 配置

- **环境变量**：`CLOUDFLARE_API_TOKEN` 和 `CLOUDFLARE_ACCOUNT_ID`，两者都必须设置
- **设置**：`batch.enabled` 控制批处理工具。停用方法：运行 `omp plugin config set @omp-provider-capabilities/cloudflare batch.enabled false`，或使用插件设置界面，然后重启 OMP。如果是用 `scripts/install.sh` 安装的，请改为在 `~/.omp/agent/config.yml` 中设置 `ompProviderCapabilities: {cloudflare: {batch.enabled: false}}`。

## 注意事项

- Cloudflare 无法取消已进入队列的批次，因此 `cancel` 操作会返回错误。
- 输入格式取决于各模型的批处理 schema：`gpt-oss` 不接受 `maxTokens`；对于 Llama 3.3，所有消息会合并为一个提示词。
- 任务（包括提示词和结果）保存在工作目录下的 `.batch-store.json` 中，请勿将其纳入版本控制。批次最长可能需要 24 小时，不要频繁轮询。

## 安装

```sh
omp plugin install @omp-provider-capabilities/cloudflare
```

[返回索引](../INDEX.md) · [英文 README](../../../../packages/cloudflare/README.md)
