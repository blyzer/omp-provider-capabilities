# @omp-provider-capabilities/opencode-harness

通过官方 `@opencode/sdk`，让 OMPv1 把 OpenCode 作为外部编码代理来控制。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `opencode_spawn` | 启动新的 OpenCode 会话。参数：`task`，以及可选的 `workspacePath` |
| `opencode_status` | 查看会话状态 |
| `opencode_cancel` | 取消正在运行的会话 |

## 前提条件与配置

- 安装 `@opencode/sdk`（可选的 peer 依赖）
- 安装 OpenCode CLI 并完成认证
- `package.json` 声明了设置 `opencodeHarness.enabled`，默认值为 `true`。目前包内代码不读取它，因此改为 `false` 不会停用相应功能。

## 注意事项

- 本包没有用于答复代理权限请求的工具。如果代理需要批准才能继续，请先在 OpenCode 自己的配置中设置权限。
- 目前不统计 token 用量，状态中的 token 数始终为 0。
- `opencode_status` 不返回代理的回复文本；请在工作目录中查看代理所做的更改。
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
