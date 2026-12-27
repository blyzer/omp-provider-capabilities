# @omp-provider-capabilities/muse-code-harness

通过官方 `@muse-code/sdk` 和 Muse Session Protocol（MSP），让 OMPv1 把 Meta 的 Muse Code 作为外部编码代理来控制。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `muse_code_spawn` | 启动新的 Muse Code 会话。参数：`task`，以及可选的 `workspacePath` 和 `model` |
| `muse_code_status` | 查看状态；会话结束后返回回答或错误 |
| `muse_code_cancel` | 取消正在运行的会话 |

## 前提条件与配置

- 安装 `@muse-code/sdk`（可选的 peer 依赖）
- 安装 Muse Code CLI（`muse`）并完成认证
- 将 `museCodeHarness.enabled` 设为 `false` 后，本包不再注册工具。停用方法：运行 `omp plugin config set @omp-provider-capabilities/muse-code-harness museCodeHarness.enabled false`，或使用插件设置界面，然后重启 OMP。如果是用 `scripts/install.sh` 安装的，请改为在 `~/.omp/agent/config.yml` 中设置 `ompProviderCapabilities: {muse-code-harness: {enabled: false}}`。

## 注意事项

- **这些工具会拒绝 Muse Code 的权限请求**，因为没有人可以答复；`muse_code_status` 会在 `declinedPermissions` 中列出被拒绝的请求。如需不经询问全部批准，请运行 `omp plugin config set @omp-provider-capabilities/muse-code-harness museCodeHarness.permissions approve` 并重启 OMP；仅当你在所有项目中都能接受时才这样做。策略规定必须由人处理的请求仍会被拒绝。项目中的文件和环境变量无法更改此设置。如果项目的 `.env` 文件设置了决定 OMP 文件位置的变量（例如 `HOME` 或 `XDG_DATA_HOME`），该项目中的请求一律会被拒绝。在 Linux 上，如果 OMP 的文件不在 `~/.omp` 下，执行 `/fork` 或 `/restart` 之后也会拒绝；在任何系统上，只要 `PI_CODING_AGENT_DIR` 是相对路径，或 `XDG_DATA_HOME` 是指向含有 OMP 文件的文件夹的相对路径，也会拒绝。如果是用 `scripts/install.sh` 安装的，请改为在 `~/.omp/agent/config.yml` 中设置 `ompProviderCapabilities: {muse-code-harness: {permissions: approve}}`。
- 在自己的代码中，`createMuseCodeAdapter()` 会等待你的答复：读取 `status().pendingApprovals` 并用 `approve()` 答复，或传入 `permissions: "decline"` 或 `"approve"`。
- 用 `model` 指定模型，使用 Muse Code 的标识符；不指定时使用 Muse Code 的默认模型。
- 代理不会停下来提问，因为没有人可以回答。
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
