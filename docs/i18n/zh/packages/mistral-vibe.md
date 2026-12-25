# @omp-provider-capabilities/mistral-vibe

通过共享的 ACP 客户端运行 `vibe-acp`，让 OMPv1 把 Mistral Vibe 作为外部编码代理来控制。Mistral 的批处理和 Conversations API 工具在 [mistral](mistral.md) 包中。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `mistral_vibe_spawn` | 启动新的 Mistral Vibe 会话。参数：`task`，以及可选的 `workspacePath` |
| `mistral_vibe_status` | 查看状态；会话结束后返回回答或错误 |
| `mistral_vibe_cancel` | 取消正在运行的会话 |

## 前提条件与配置

先安装 Vibe CLI，它同时提供 `vibe` 和 `vibe-acp`：

```sh
curl -LsSf https://mistral.ai/vibe/install.sh | bash
# 或：uv tool install --python 3.14 mistral-vibe

command -v vibe-acp
```

- 运行一次 `vibe` 完成认证（通过浏览器或 API 密钥，凭据位于 `~/.vibe/`）
- 如果 `vibe-acp` 不在 PATH 中，请用环境变量 `MISTRAL_VIBE_ACP_PATH` 或 `VIBE_ACP_PATH` 指定其路径
- 官方文档：[在其他 IDE 中使用 Vibe](https://docs.mistral.ai/vibe/code/use-vibe-in-other-ides)、[ACP 设置](https://github.com/mistralai/mistral-vibe/blob/main/docs/acp-setup.md)
- 将 `mistral-vibe.enabled` 设为 `false` 后，本包不再注册工具。停用方法：运行 `omp plugin config set @omp-provider-capabilities/mistral-vibe mistral-vibe.enabled false`，或使用插件设置界面，然后重启 OMP。如果是用 `scripts/install.sh` 安装的，请改为在 `~/.omp/agent/config.yml` 中设置 `ompProviderCapabilities: {mistral-vibe: {enabled: false}}`。

## 注意事项

- 代理是 OMP 的子进程，需要保持 stdio 连接，OMP 退出后它也会终止。详见 [harness](harness.md)。
- 由于无人可以答复，这些工具会自动拒绝代理的权限请求，并在 `mistral_vibe_status` 的 `declinedPermissions` 中列出。如果代理需要这些权限，请先在它自己的 CLI 中授予。
- 只有代理上报时才会显示 token 用量，否则为 0。
- 会话结束后，`mistral_vibe_status` 在 `output` 中返回代理的回答，或在 `error` 中返回错误。如果运行中途失败，`output` 可能不完整。
- 请不要使用已弃用的 Mistral Code Enterprise JetBrains 插件；Mistral 官方支持的方式是通过 ACP 使用 Vibe。

## 安装

```sh
omp plugin install @omp-provider-capabilities/mistral-vibe
```

[返回索引](../INDEX.md) · [英文 README](../../../../packages/mistral-vibe/README.md)
