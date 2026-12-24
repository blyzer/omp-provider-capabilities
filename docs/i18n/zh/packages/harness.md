# @omp-provider-capabilities/harness

控制外部编码代理的共享库，供各个 harness 适配器使用。它没有扩展工厂函数，不会注册任何 OMP 工具；要在 OMP 中使用某个代理，请安装对应的适配器包（见[索引](../INDEX.md)）。

## 主要导出

- `HarnessDriver`：控制外部编码代理的统一接口
- `HarnessCapabilities`、`HarnessSession`、`HarnessEvent`：能力、会话和标准化事件的类型
- `SessionManager`：跟踪会话、状态转换和用量
- `AcpClient`：基于 stdio 的 ACP（Agent Client Protocol）客户端
- `JsonRpcTransport`：JSON-RPC 2.0 传输层

## ACP 适配器的限制

基于 ACP 的代理是 OMP 的子进程，需要一直保持 stdio 连接。OMP 退出时，代理也会随之终止，因此它们不适合后台任务、CI/CD，也不适合启动后就不再过问的任务。这类场景请直接使用厂商 CLI 的无界面或服务器模式：

| 代理 | 模式 | 命令 |
|---|---|---|
| Grok Build | 无界面，返回单个 JSON 结果 | `grok -p "prompt" --output-format json` |
| Grok Build | 无界面，流式 NDJSON | `grok -p "prompt" --output-format streaming-json` |
| Grok Build | WebSocket 服务器 | `grok agent serve --bind 127.0.0.1:2419 --secret <token>` |
| DeepSeek | 无界面，NDJSON 事件 | `dsh --profile headless "job" --json` |
| DeepSeek | 恢复无界面会话 | `dsh --profile headless "job" --session-id <id>` |

## 设置

`package.json` 声明了 `daemon.enabled`（默认 `false`）、`daemon.timeout`（默认 `300` 秒，`0` 表示永不超时）和 `daemon.maxSessions`（默认 `10`，范围 1 到 100）。目前包内代码不读取这些值。

## 安装

```sh
npm install @omp-provider-capabilities/harness
```

[返回索引](../INDEX.md) · [英文 README](../../../../packages/harness/README.md)
