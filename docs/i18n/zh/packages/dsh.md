# @omp-provider-capabilities/dsh

通过共享的 ACP 客户端运行 `dsh acp`，让 OMPv1 把 DeepSeek Harness（DSH）作为外部编码代理来控制。

## OMP 工具

| 工具 | 用途 |
|---|---|
| `dsh_spawn` | 启动新的 DeepSeek Harness（DSH）会话。参数：`task`，以及可选的 `workspacePath` |
| `dsh_status` | 查看会话状态 |
| `dsh_cancel` | 取消正在运行的会话 |

## 前提条件与配置

- 安装 DeepSeek Harness（DSH）CLI，并确保 `dsh acp` 可以运行
- 如果可执行文件不在 PATH 中，请用环境变量 `DSH_PATH` 指定其路径
- `package.json` 声明了设置 `dsh.enabled`，默认值为 `true`。目前包内代码不读取它，因此改为 `false` 不会停用相应功能。

## 注意事项

- 代理是 OMP 的子进程，需要保持 stdio 连接，OMP 退出后它也会终止。详见 [harness](harness.md)。
- 本包没有用于答复代理权限请求的工具。如果代理需要批准才能继续，请先在它自己的 CLI 中配置权限。
- 目前不统计 token 用量，状态中的 token 数始终为 0。
- `dsh_status` 不返回代理的回复文本；请在工作目录中查看代理所做的更改。
- 如需在 CI/CD 或后台运行，请直接使用 `dsh --profile headless`。

## 安装

```sh
omp plugin install @omp-provider-capabilities/dsh
```

[返回索引](../INDEX.md) · [英文 README](../../../../packages/dsh/README.md)
