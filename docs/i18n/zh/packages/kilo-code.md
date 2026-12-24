# @omp-provider-capabilities/kilo-code

通过共享的 ACP 客户端运行 `kilo acp`，让 OMPv1 把 Kilo Code 作为外部编码代理来控制。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `kilo_code_spawn` | 启动新的 Kilo Code 会话。参数：`task`，以及可选的 `workspacePath` |
| `kilo_code_status` | 查看会话状态 |
| `kilo_code_cancel` | 取消正在运行的会话 |

## 前提条件与配置

- 安装 Kilo Code CLI，并确保 `kilo acp` 可以运行
- 如果可执行文件不在 PATH 中，请用环境变量 `KILO_CODE_PATH` 指定其路径
- `package.json` 声明了设置 `kilo-code.enabled`，默认值为 `true`。目前包内代码不读取它，因此改为 `false` 不会停用相应功能。

## 注意事项

- 代理是 OMP 的子进程，需要保持 stdio 连接，OMP 退出后它也会终止。详见 [harness](harness.md)。
- 本包没有用于答复代理权限请求的工具。如果代理需要批准才能继续，请先在它自己的 CLI 中配置权限。
- 目前不统计 token 用量，状态中的 token 数始终为 0。
- `kilo_code_status` 不返回代理的回复文本；请在工作目录中查看代理所做的更改。
- Kilo Code 自身还提供服务器模式（`kilo serve`）、附加模式（`kilo attach`）和远程中继（`kilo remote`）。

## 安装

```sh
omp plugin install @omp-provider-capabilities/kilo-code
```

[返回索引](../INDEX.md) · [英文 README](../../../../packages/kilo-code/README.md)
