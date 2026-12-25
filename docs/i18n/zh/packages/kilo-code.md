# @omp-provider-capabilities/kilo-code

通过共享的 ACP 客户端运行 `kilo acp`，让 OMPv1 把 Kilo Code 作为外部编码代理来控制。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `kilo_code_spawn` | 启动新的 Kilo Code 会话。参数：`task`，以及可选的 `workspacePath` |
| `kilo_code_status` | 查看状态；会话结束后返回回答或错误 |
| `kilo_code_cancel` | 取消正在运行的会话 |

## 前提条件与配置

- 安装 Kilo Code CLI，并确保 `kilo acp` 可以运行
- 如果可执行文件不在 PATH 中，请用环境变量 `KILO_CODE_PATH` 指定其路径
- 将 `kilo-code.enabled` 设为 `false` 后，本包不再注册工具。停用方法：运行 `omp plugin config set @omp-provider-capabilities/kilo-code kilo-code.enabled false`，或使用插件设置界面，然后重启 OMP。如果是用 `scripts/install.sh` 安装的，请改为在 `~/.omp/agent/config.yml` 中设置 `ompProviderCapabilities: {kilo-code: {enabled: false}}`。

## 注意事项

- 代理是 OMP 的子进程，需要保持 stdio 连接，OMP 退出后它也会终止。详见 [harness](harness.md)。
- 由于无人可以答复，这些工具会自动拒绝代理的权限请求，并在 `kilo_code_status` 的 `declinedPermissions` 中列出。如果代理需要这些权限，请先在它自己的 CLI 中授予。
- 只有代理上报时才会显示 token 用量，否则为 0。
- 会话结束后，`kilo_code_status` 在 `output` 中返回代理的回答，或在 `error` 中返回错误。如果运行中途失败，`output` 可能不完整。
- Kilo Code 自身还提供服务器模式（`kilo serve`）、附加模式（`kilo attach`）和远程中继（`kilo remote`）。

## 安装

```sh
omp plugin install @omp-provider-capabilities/kilo-code
```

[返回索引](../INDEX.md) · [英文 README](../../../../packages/kilo-code/README.md)
