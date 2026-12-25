# @omp-provider-capabilities/opencode-harness

通过官方 `@opencode/sdk`，让 OMPv1 把 OpenCode 作为外部编码代理来控制。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `opencode_spawn` | 启动新的 OpenCode 会话。参数：`task`，以及可选的 `workspacePath` 和 `model` |
| `opencode_status` | 查看状态；会话结束后返回回答或错误 |
| `opencode_cancel` | 取消正在运行的会话 |

## 前提条件与配置

- 安装 `@opencode/sdk`（可选的 peer 依赖）
- 安装 OpenCode CLI 并完成认证
- 将 `opencodeHarness.enabled` 设为 `false` 后，本包不再注册工具。停用方法：运行 `omp plugin config set @omp-provider-capabilities/opencode-harness opencodeHarness.enabled false`，或使用插件设置界面，然后重启 OMP。如果是用 `scripts/install.sh` 安装的，请改为在 `~/.omp/agent/config.yml` 中设置 `ompProviderCapabilities: {opencode-harness: {enabled: false}}`。

## 注意事项

- 用 `model` 指定模型，格式为 `提供商/模型`，使用 OpenCode 的标识符；不指定时使用 OpenCode 自身配置中的模型。
- 如果 OpenCode 的配置要求代理请求权限，**这些工具会拒绝该请求**，因为没有人可以答复；`opencode_status` 会在 `declinedPermissions` 中列出它，代理则在没有该权限的情况下继续。如需允许某项操作，请在 OpenCode 的配置中将其设为 `allow`。向用户提出的问题也会被取消。
- 在自己的代码中，`createOpenCodeAdapter()` 会等待你的答复：读取 `status().pendingApprovals` 并用 `approve()` 答复，或传入 `permissions: "decline"` 或 `"approve"`。批准仅对该请求有效；拒绝其中一个会同时拒绝同一步骤中的其他请求。
- 子代理和后台命令全部完成后，会话才会结束。如果只剩后台命令，最多等待 10 分钟（因为服务器进程不会自行结束），之后 OpenCode 会停止它们。在代码中可用 `shellWaitMs` 更改该时间。
- `usage` 累计所有模型调用（包括子代理）的 token 数，`requests` 为代理的步骤数。还会累计 OpenCode 估算的美元费用。`inputTokens` 不含缓存的 token。
- 会话结束后，`opencode_status` 在 `output` 中返回代理的回答，或在 `error` 中返回错误。如果运行中途失败，`output` 可能不完整。
- OpenCode 自身还提供服务器模式（`opencode serve`）和 Web 界面（`opencode web`），本包不管理它们。

## 安装

```sh
omp plugin install @omp-provider-capabilities/opencode-harness

# 在 OMP 插件目录中安装 SDK
cd ~/.omp/plugins
npm install @opencode/sdk
```

请务必在 `~/.omp/plugins` 中运行 `npm install`；装在其他目录时，插件找不到该 SDK。

[返回索引](../INDEX.md) · [英文 README](../../../../packages/opencode-harness/README.md)
