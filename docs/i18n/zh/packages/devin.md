# @omp-provider-capabilities/devin

Devin 的提供商扩展，导出 `DevinAgentSDK` 和 `DEVIN_PROVIDER_ID`。OMPv1 已原生支持 Devin 及其 SWE 模型的流式传输，请直接使用 OMPv1 内置的提供商。

## 限制

- Devin 没有公开的聊天 API，因此 `DevinAgentSDK` **不可用**：`isAvailable()` 返回 `false`，`run()` 返回说明原因的错误，不会发送任何请求。
- 本包不注册任何 OMP 工具。
- `package.json` 声明了设置 `agentSdk.enabled`，默认值为 `true`。目前包内代码不读取它，因此改为 `false` 不会停用相应功能。

## 安装

```sh
omp plugin install @omp-provider-capabilities/devin
```

该包不在 marketplace 目录中，`scripts/install.sh` 也不会安装它。

[返回索引](../INDEX.md) · [英文 README](../../../../packages/devin/README.md)
