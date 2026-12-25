# @omp-provider-capabilities/codex

通过官方 `@openai/codex-sdk`，让 OMPv1 把 Codex 作为**外部**编码代理来控制。它不是另一个 OMP 聊天提供商；推理仍使用 OMPv1 原生的 `openai-codex-*`。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `codex_spawn` | 启动新的 Codex 会话。参数：`task`，以及可选的 `workspacePath` 和 `model` |
| `codex_status` | 查看状态；会话结束后返回回答或错误 |
| `codex_cancel` | 取消正在运行的会话 |

## 前提条件与配置

- 安装 `@openai/codex-sdk`
- 通过 Codex CLI 或 ChatGPT 登录，也可以设置 `OPENAI_API_KEY` 或 `CODEX_API_KEY`
- 将 `codex.enabled` 设为 `false` 后，本包不再注册工具。停用方法：运行 `omp plugin config set @omp-provider-capabilities/codex codex.enabled false`，或使用插件设置界面，然后重启 OMP。如果是用 `scripts/install.sh` 安装的，请改为在 `~/.omp/agent/config.yml` 中设置 `ompProviderCapabilities: {codex: {enabled: false}}`。

## 注意事项

- 启动会话时会跳过 Codex 的 Git 仓库检查，因此它也会在没有版本控制的目录中工作。
- 本包不设置 Codex 的批准策略，也没有用于答复权限请求的工具。请先在 Codex 自己的配置中设置权限。
- 会话结束后，`codex_status` 在 `output` 中返回代理的回答，或在 `error` 中返回错误。如果运行中途失败，`output` 可能不完整。

## 安装

```sh
omp plugin install @omp-provider-capabilities/codex

# 在 OMP 插件目录中安装 SDK
cd ~/.omp/plugins
npm install @openai/codex-sdk
```

请务必在 `~/.omp/plugins` 中运行 `npm install`；装在其他目录时，插件找不到该 SDK。

[返回索引](../INDEX.md) · [英文 README](../../../../packages/codex/README.md)
