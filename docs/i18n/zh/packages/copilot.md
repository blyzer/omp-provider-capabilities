# @omp-provider-capabilities/copilot

通过官方 `@microsoft/copilot-sdk`，让 OMPv1 把 GitHub Copilot 作为外部编码代理来控制。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `copilot_spawn` | 启动新的 Copilot 会话。参数：`task`，以及可选的 `workspacePath` 和 `model` |
| `copilot_status` | 查看状态；会话结束后返回回答或错误 |
| `copilot_cancel` | 取消正在运行的会话 |

也可以在自己的代码中使用导出的 `createCopilotAdapter()`，它提供 `start`、`events`、`cancel` 和 `dispose` 等方法。

## 前提条件与配置

- 安装 `@microsoft/copilot-sdk`；如果缺少它，会话会失败并给出安装提示
- 将 `copilot.enabled` 设为 `false` 后，本包不再注册工具。停用方法：运行 `omp plugin config set @omp-provider-capabilities/copilot copilot.enabled false`，或使用插件设置界面，然后重启 OMP。如果是用 `scripts/install.sh` 安装的，请改为在 `~/.omp/agent/config.yml` 中设置 `ompProviderCapabilities: {copilot: {enabled: false}}`。

## 注意事项

- **这些工具会拒绝 Copilot 的权限请求**，因为没有人可以答复；`copilot_status` 会在 `declinedPermissions` 中列出被拒绝的请求。如需不经询问全部批准，请运行 `omp plugin config set @omp-provider-capabilities/copilot copilot.permissions approve` 并重启 OMP；仅当你在所有项目中都能接受时才这样做。策略规定必须由人处理的请求仍会被拒绝。项目中的文件和环境变量无法更改此设置。如果项目的 `.env` 文件设置了决定 OMP 文件位置的变量（例如 `HOME` 或 `XDG_DATA_HOME`），该项目中的请求一律会被拒绝。在 Linux 上，如果 OMP 的文件不在 `~/.omp` 下，执行 `/fork` 或 `/restart` 之后也会拒绝；在任何系统上，只要 `PI_CODING_AGENT_DIR` 是相对路径，或 `XDG_DATA_HOME` 是指向含有 OMP 文件的文件夹的相对路径，也会拒绝。如果是用 `scripts/install.sh` 安装的，请改为在 `~/.omp/agent/config.yml` 中设置 `ompProviderCapabilities: {copilot: {permissions: approve}}`。
- 在自己的代码中，`createCopilotAdapter()` 会等待你的答复：读取 `status().pendingApprovals` 并用 `approve()` 答复，或传入 `permissions: "decline"` 或 `"approve"`。
- 不支持持久会话和会话恢复。
- 用 `model` 指定模型，使用 Copilot 的标识符；不指定时使用 Copilot 的默认模型。
- `usage` 累计所有模型调用（包括子代理）的 token 数和请求数。`inputTokens` 包含缓存的 token。不含费用，因为 Copilot 不提供美元金额。
- 会话结束后，`copilot_status` 在 `output` 中返回代理的回答，或在 `error` 中返回错误。如果运行中途失败，`output` 可能不完整。

## 安装

```sh
omp plugin install @omp-provider-capabilities/copilot

# 在 OMP 插件目录中安装 SDK
cd ~/.omp/plugins
npm install @microsoft/copilot-sdk
```

请务必在 `~/.omp/plugins` 中运行 `npm install`；装在其他目录时，插件找不到该 SDK。

[返回索引](../INDEX.md) · [英文 README](../../../../packages/copilot/README.md)
