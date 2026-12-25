# @omp-provider-capabilities/google-adk

通过官方 Google Agent Development Kit（`@google/adk`），在后台向 Gemini 模型提问并读取回答。可以同时运行多个会话。它**不是** Google Antigravity，后者由 OMPv1 原生支持。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `google_adk_spawn` | 启动新的 Google ADK 会话。参数：`task`，以及可选的 Gemini 模型 id `model` |
| `google_adk_status` | 查看状态；会话结束后返回回答或错误 |
| `google_adk_cancel` | 取消正在运行的会话 |

## 配置

设置以下任一环境变量：`GOOGLE_GENAI_API_KEY`、`GOOGLE_API_KEY` 或 `GEMINI_API_KEY`。

## 注意事项

- 将 `googleAdk.enabled` 设为 `false` 后，本包不再注册工具。停用方法：运行 `omp plugin config set @omp-provider-capabilities/google-adk googleAdk.enabled false`，或使用插件设置界面，然后重启 OMP。如果是用 `scripts/install.sh` 安装的，请改为在 `~/.omp/agent/config.yml` 中设置 `ompProviderCapabilities: {google-adk: {enabled: false}}`。
- **仅支持文本**：代理没有任何工具，只能看到任务文本，无法读取文件、修改代码或运行命令。请把模型需要的全部信息写进 `task`。
- `@google/adk` 在单独的进程中运行，因此不会受到其他扩展的干扰。

## 安装

```sh
omp plugin install @omp-provider-capabilities/google-adk
```

该命令会同时安装 `@google/adk`。

[返回索引](../INDEX.md) · [英文 README](../../../../packages/google-adk/README.md)
