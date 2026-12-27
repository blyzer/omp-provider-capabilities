# @omp-provider-capabilities/claude-code

通过官方 `@anthropic-ai/claude-agent-sdk`，让 OMPv1 把 Claude Code 作为外部编码代理来控制。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `claude_code_spawn` | 启动新的 Claude Code 会话。参数：`task`，以及可选的 `workspacePath` 和 `model` |
| `claude_code_status` | 查看状态；会话结束后返回回答或错误 |
| `claude_code_cancel` | 取消正在运行的会话 |

## 前提条件与配置

- 安装 `@anthropic-ai/claude-agent-sdk`（可选的 peer 依赖）
- **必须设置 `ANTHROPIC_API_KEY`**。如果只登录了 Claude Code CLI 而没有设置该变量，`claude_code_spawn` 会报错
- 将 `claudeCode.enabled` 设为 `false` 后，本包不再注册工具。`claude_code_spawn` 未传入 `model` 时，使用 `claudeCode.model` 指定的模型。停用方法：运行 `omp plugin config set @omp-provider-capabilities/claude-code claudeCode.enabled false`，或使用插件设置界面，然后重启 OMP。如果是用 `scripts/install.sh` 安装的，请改为在 `~/.omp/agent/config.yml` 中设置 `ompProviderCapabilities: {claude-code: {enabled: false}}`。

## 注意事项

- 会话以 `acceptEdits` 权限模式运行，即**自动接受文件修改**，每个会话最多 50 个回合。请只在你信任的工作目录中使用。
- 其他需要权限的操作都会被拒绝，因为没有人可以答复，包括大多数 shell 命令，例如 `npm test`。`claude_code_status` 会在 `declinedPermissions` 中列出被拒绝的操作；即便如此，会话仍可能以 `completed` 结束。如需在你的所有项目中允许某个命令，请在 `~/.claude/settings.json` 中添加规则，例如 `{"permissions": {"allow": ["Bash(npm test:*)"]}}`。
- 会话结束后，`claude_code_status` 在 `output` 中返回代理的回答，或在 `error` 中返回错误。如果运行中途失败，`output` 可能不完整。

## 安装

```sh
omp plugin install @omp-provider-capabilities/claude-code

# 在 OMP 插件目录中安装 SDK
cd ~/.omp/plugins
npm install @anthropic-ai/claude-agent-sdk
```

请务必在 `~/.omp/plugins` 中运行 `npm install`；装在其他目录时，插件找不到该 SDK。

[返回索引](../INDEX.md) · [英文 README](../../../../packages/claude-code/README.md)
