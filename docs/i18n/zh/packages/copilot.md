# @omp-provider-capabilities/copilot

通过官方 `@microsoft/copilot-sdk`，让 OMPv1 把 GitHub Copilot 作为外部编码代理来控制。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `copilot_spawn` | 启动新的 Copilot 会话。参数：`task`，以及可选的 `workspacePath` |
| `copilot_status` | 查看状态；会话结束后返回回答或错误 |
| `copilot_cancel` | 取消正在运行的会话 |

也可以在自己的代码中使用导出的 `createCopilotAdapter()`，它提供 `start`、`events`、`cancel` 和 `dispose` 等方法。

## 前提条件与配置

- 安装 `@microsoft/copilot-sdk`；如果缺少它，会话会失败并给出安装提示
- `package.json` 声明了设置 `copilot.enabled`，默认值为 `true`。目前包内代码不读取它，因此改为 `false` 不会停用相应功能。

## 注意事项

- 会话会使用 SDK 的 `approveAll` **自动批准所有权限请求**。请只在你信任的工作目录中使用。
- 不支持持久会话和会话恢复，也不能通过 `copilot_spawn` 选择模型。
- 目前不统计 token 用量，状态中的 token 数始终为 0。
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
