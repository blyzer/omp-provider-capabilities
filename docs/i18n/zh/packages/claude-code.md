# @omp-provider-capabilities/claude-code

通过官方 `@anthropic-ai/claude-agent-sdk`，让 OMPv1 把 Claude Code 作为外部编码代理来控制。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `claude_code_spawn` | 启动新的 Claude Code 会话。参数：`task`，以及可选的 `workspacePath` 和 `model` |
| `claude_code_status` | 查看会话状态 |
| `claude_code_cancel` | 取消正在运行的会话 |

## 前提条件与配置

- 安装 `@anthropic-ai/claude-agent-sdk`（可选的 peer 依赖）
- **必须设置 `ANTHROPIC_API_KEY`**。如果只登录了 Claude Code CLI 而没有设置该变量，`claude_code_spawn` 会报错
- `package.json` 声明了设置 `claudeCode.enabled`（默认 `true`）和 `claudeCode.model`（默认为空）。目前包内代码不读取它们

## 注意事项

- 会话以 `acceptEdits` 权限模式运行，即**自动接受文件修改**，每个会话最多 50 个回合。请只在你信任的工作目录中使用。
- 本包没有用于答复权限请求的工具。如果 `acceptEdits` 未涵盖的操作需要批准，请先在 Claude Code 自己的设置中配置权限。
- `claude_code_spawn` 虽然接受 `model` 参数，但目前不会将其传给会话。
- 目前无法取得 token 用量和费用，状态中的这两项始终为 0。
- `claude_code_status` 不返回代理的回复文本；请在工作目录中查看代理所做的更改。

## 安装

```sh
omp plugin install @omp-provider-capabilities/claude-code

# 在 OMP 插件目录中安装 SDK
cd ~/.omp/plugins
npm install @anthropic-ai/claude-agent-sdk
```

请务必在 `~/.omp/plugins` 中运行 `npm install`；装在其他目录时，插件找不到该 SDK。

[返回索引](../INDEX.md) · [英文 README](../../../../packages/claude-code/README.md)
