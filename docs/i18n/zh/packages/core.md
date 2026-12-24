# @omp-provider-capabilities/core

供本仓库其他包使用的共享库。它没有扩展工厂函数，不会注册任何 OMP 工具；安装提供商包时会作为依赖自动装上。只有在自己的代码中使用它时，才需要单独安装。

## 主要导出

- **批处理**：`BatchClient`、`OpenAICompatibleBatchClient`、`BatchStore`、`BatchEligibility`、`registerBatchTools`，以及任务状态机
- **凭据**：`CredentialResolver` 判断现有凭据能否用于批处理 API。认证本身由 OMP 负责
- **能力信息**：`CapabilityRegistry`、`BetaFeatureRegistry`
- **代理循环**：`runAgentLoop`、`runChatCompletionsAgent`、`runResponsesAgent`、`AgentSDKRegistry`
- **MCP**：重新导出官方 `@modelcontextprotocol/sdk`，并提供 `createMCPServer`、`createStdioMCPServer` 等便捷函数
- **设置**：`getSettings`、`writeSettings`、`discoverPackages`、`getAllSettings`
- **提供商注册**：`createTableRegistrar`

## 设置

设置写在 `~/.omp/agent/config.yml` 的 `ompProviderCapabilities` 下。用 `getSettings` 读取时，`OMP_PROVIDER_CAPABILITIES_*` 环境变量优先于该文件。

`ui.language`（`en`、`es`、`zh`、`pt`，默认 `en`）目前只决定设置摘要中显示的语言值，输出内容仍为英文。它只从 `config.yml` 读取，不受环境变量影响。

## 安装

```sh
npm install @omp-provider-capabilities/core
```

[返回索引](../INDEX.md) · [英文 README](../../../../packages/core/README.md)
