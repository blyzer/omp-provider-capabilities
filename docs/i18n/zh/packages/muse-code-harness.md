# @omp-provider-capabilities/muse-code-harness

通过官方 `@muse-code/sdk` 和 Muse Session Protocol（MSP），让 OMPv1 把 Meta 的 Muse Code 作为外部编码代理来控制。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `muse_code_spawn` | 启动新的 Muse Code 会话。参数：`task`，以及可选的 `workspacePath` |
| `muse_code_status` | 查看状态；会话结束后返回回答或错误 |
| `muse_code_cancel` | 取消正在运行的会话 |

## 前提条件与配置

- 安装 `@muse-code/sdk`（可选的 peer 依赖）
- 安装 Muse Code CLI（`muse`）并完成认证
- `package.json` 声明了设置 `museCodeHarness.enabled`，默认值为 `true`。目前包内代码不读取它，因此改为 `false` 不会停用相应功能。

## 注意事项

- 收到批准请求时，适配器会**自动选择第一个选项**，不会询问你。请只在你信任的工作目录中使用。
- 会话结束后，`muse_code_status` 在 `output` 中返回代理的回答，或在 `error` 中返回错误。如果运行中途失败，`output` 可能不完整。

## 安装

```sh
omp plugin install @omp-provider-capabilities/muse-code-harness

# 在 OMP 插件目录中安装 SDK
cd ~/.omp/plugins
npm install @muse-code/sdk
```

请务必在 `~/.omp/plugins` 中运行 `npm install`；装在其他目录时，插件找不到该 SDK。

[返回索引](../INDEX.md) · [英文 README](../../../../packages/muse-code-harness/README.md)
