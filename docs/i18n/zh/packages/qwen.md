# @omp-provider-capabilities/qwen

通过阿里云 Dashscope 兼容 OpenAI 的 API，为 OMP 提供 Qwen 批处理。批处理任务支持 256K 上下文。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `qwen_batch_submit` | 提交批次（折扣 50%），每个批次只能使用一个模型 |
| `qwen_batch_job` | 列出任务、查看状态、读取结果或取消任务 |

包中还导出 `QwenAgentSDK`，可在自己的代码中运行工具调用循环，默认模型为 `qwen3.7-plus`。

## 配置

- **环境变量**：`DASHSCOPE_API_KEY`
- **地域**：默认使用北京端点。如果密钥属于新加坡地域，请设置：

```sh
export DASHSCOPE_BATCH_BASE_URL=https://dashscope-intl.aliyuncs.com/compatible-mode
```

- **设置**：`batch.enabled` 控制批处理工具。停用方法：运行 `omp plugin config set @omp-provider-capabilities/qwen batch.enabled false`，或使用插件设置界面，然后重启 OMP。如果是用 `scripts/install.sh` 安装的，请改为在 `~/.omp/agent/config.yml` 中设置 `ompProviderCapabilities: {qwen: {batch.enabled: false}}`。

## 注意事项

- `DASHSCOPE_BATCH_BASE_URL` 只影响批处理；`QwenAgentSDK` 始终使用北京端点。
- 任务（包括提示词和结果）保存在工作目录下的 `.batch-store.json` 中，请勿将其纳入版本控制。批次最长可能需要 24 小时，不要频繁轮询。

## 安装

```sh
omp plugin install @omp-provider-capabilities/qwen
```

[返回索引](../INDEX.md) · [英文 README](../../../../packages/qwen/README.md)
