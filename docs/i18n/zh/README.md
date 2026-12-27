# OMP Provider Capabilities

面向 OMPv1 的 **OMP External Agents**：基于厂商 SDK/ACP 的 harness、提供商**批处理** API，以及厂商**服务器端工具**（Anthropic Advisor Tool，OpenAI/xAI/Mistral 托管工具等）。凡是 OMPv1 已原生提供的能力，例如 Watchdog Advisor、web_search、认证、模型目录、Antigravity 和聊天提示词缓存，都优先使用原生实现。**每个提供商如何取舍**，见 [`docs/research/provider-capabilities/19-native-first-cutover.md`](../../research/provider-capabilities/19-native-first-cutover.md)。

**仓库内共 31 个包** · **20 个推荐安装的扩展** · **core + harness 两个库** · **使用 `bun test` 测试**

## 包

### 核心基础设施

| 包 | 说明 |
|---|---|
| [`@omp-provider-capabilities/core`](packages/core.md) | 共享基础设施：批处理状态机、持久化、资格判定、能力注册表、官方 MCP SDK、设置自动发现 |
| [`@omp-provider-capabilities/harness`](packages/harness.md) | 共享 harness 基础设施：驱动契约、类型、会话管理、ACP 协议客户端、JSON-RPC 传输 |

### 提供商包（17 个）

| 包 | 说明 |
|---|---|
| [`@omp-provider-capabilities/anthropic`](packages/anthropic.md) | Anthropic：批处理、Advisor Tool / Tool Search / Programmatic Tools（直接 HTTP）、Agent SDK 封装 |
| [`@omp-provider-capabilities/openai`](packages/openai.md) | OpenAI：批处理 API、服务器端工具、Agent SDK 封装 |
| [`@omp-provider-capabilities/xai`](packages/xai.md) | xAI：批处理 API、代理式工具、Agent SDK 封装 |
| [`@omp-provider-capabilities/openrouter`](packages/openrouter.md) | OpenRouter：批处理 API、服务器工具、Agent SDK 封装 |
| [`@omp-provider-capabilities/qwen`](packages/qwen.md) | Qwen/阿里巴巴：批处理 API（兼容 OpenAI）、Agent SDK 封装 |
| [`@omp-provider-capabilities/together`](packages/together.md) | Together AI：批处理 API（兼容 OpenAI）、Agent SDK 封装 |
| [`@omp-provider-capabilities/mistral`](packages/mistral.md) | Mistral：批处理 API、Agents API、Agent SDK 封装 |
| [`@omp-provider-capabilities/cloudflare`](packages/cloudflare.md) | Cloudflare Workers AI：异步批处理（基于队列）、Agent SDK 封装 |
| [`@omp-provider-capabilities/anonymous-providers`](packages/anonymous-providers.md) | 无需账号的免费模型（Kilo 免费模型、AI Horde）。每一个都默认关闭，需要手动开启 |
| [`google`](packages/google.md) … [`junie`](packages/junie.md) | **不推荐安装**：OMPv1 已收录这些提供商的模型并支持流式传输，见[原生优先切换说明（英文）](../../research/provider-capabilities/19-native-first-cutover.md) |

### Harness 适配器（12 个）

每个 harness 适配器都可以单独安装，并会自动注册 OMP 工具。按需安装即可。

每个推荐安装的 harness 包都会注册三个 OMP 工具：
- **`*_spawn`**：启动新会话
- **`*_status`**：查看会话状态，并在结束后返回代理的回答
- **`*_cancel`**：取消正在运行的会话

| 包 | SDK/协议 | OMP 工具 |
|---|---|---|
| [`@omp-provider-capabilities/claude-code`](packages/claude-code.md) | `@anthropic-ai/claude-agent-sdk` | `claude_code_spawn`, `claude_code_status`, `claude_code_cancel` |
| [`@omp-provider-capabilities/codex`](packages/codex.md) | `@openai/codex-sdk` | `codex_spawn`, `codex_status`, `codex_cancel` |
| [`@omp-provider-capabilities/google-adk`](packages/google-adk.md) | `@google/adk` | `google_adk_spawn`, `google_adk_status`, `google_adk_cancel` |
| [`@omp-provider-capabilities/copilot`](packages/copilot.md) | `@microsoft/copilot-sdk` | `copilot_spawn`, `copilot_status`, `copilot_cancel` |
| [`@omp-provider-capabilities/muse-code-harness`](packages/muse-code-harness.md) | `@muse-code/sdk`（MSP） | `muse_code_spawn`, `muse_code_status`, `muse_code_cancel` |
| [`@omp-provider-capabilities/opencode-harness`](packages/opencode-harness.md) | `@opencode/sdk` | `opencode_spawn`, `opencode_status`, `opencode_cancel` |
| [`@omp-provider-capabilities/grok-build`](packages/grok-build.md) | 共享 ACP 客户端 | `grok_build_spawn`, `grok_build_status`, `grok_build_cancel` |
| [`@omp-provider-capabilities/dsh`](packages/dsh.md) | 共享 ACP 客户端 | `dsh_spawn`, `dsh_status`, `dsh_cancel` |
| [`@omp-provider-capabilities/kimi-code`](packages/kimi-code.md) | 共享 ACP 客户端 | `kimi_code_spawn`, `kimi_code_status`, `kimi_code_cancel` |
| [`@omp-provider-capabilities/kiro-harness`](packages/kiro-harness.md) | 共享 ACP 客户端 | `kiro_spawn`, `kiro_status`, `kiro_cancel` |
| [`@omp-provider-capabilities/kilo-code`](packages/kilo-code.md) | 共享 ACP 客户端 | `kilo_code_spawn`, `kilo_code_status`, `kilo_code_cancel` |
| [`@omp-provider-capabilities/mistral-vibe`](packages/mistral-vibe.md) | `vibe-acp`（Mistral Vibe） | `mistral_vibe_spawn`, `mistral_vibe_status`, `mistral_vibe_cancel` |

本仓库没有 Antigravity 包，因为 OMPv1 已原生支持它。

## 在 OMPv1 中安装

每个包都是独立的 OMPv1 扩展，按需安装即可：

```bash
# 安装提供商包（批处理 API + 服务器端工具）
omp plugin install @omp-provider-capabilities/anthropic

# 安装 harness 适配器（独立的包）
omp plugin install @omp-provider-capabilities/claude-code

# 从 GitHub marketplace 目录安装
omp plugin marketplace add blyzer/omp-provider-capabilities
omp plugin install anthropic@omp-provider-capabilities

# 链接本地检出的代码
omp plugin link /path/to/omp-provider-capabilities/packages/anthropic

# 或为所有可安装的包创建符号链接，用于本地开发
bash scripts/install.sh user

# 从源码加载（仅本次运行有效）
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

`core` 和 `harness` 是**库**，没有扩展工厂函数。请安装提供商包或适配器包，它们会依赖这两个库。

### OMPv1 如何识别扩展

OMPv1 会在扩展目录中查找：
1. 带有 `omp.extensions` 清单的 `package.json` → 使用其中声明的入口
2. `index.ts` 或 `index.js` → 作为入口文件加载

`packages/` 下的每个包都是独立的扩展，由 OMP 分别加载。

### 验证安装

安装后，确认扩展已加载：

```
/extensions
```

列表中应能看到来自 `omp-provider-capabilities` 各个包的条目。

## 系统要求

- **OMPv1**：扩展在 OMPv1 的扩展运行时中运行
- **Node.js 20+** 或 **Bun**：用于开发和构建
- **TypeScript 5.6+**：用于类型检查

## 核心功能

### 批处理

通过提供商的批处理 API 提交任务、轮询状态并收集结果（成本最多可降低 50%）：

| 提供商 | 包 | 折扣 | 协议 |
|---|---|---|---|
| Anthropic | `anthropic` | 50% | Message Batches API |
| OpenAI | `openai` | 50% | Batch API |
| xAI | `xai` | 20% | JSONL 文件，xAI 批处理 API |
| OpenRouter | `openrouter` | 通常为 50% | 内联请求，OpenRouter 批处理 API |
| Qwen | `qwen` | 50% | 兼容 OpenAI 的批处理 |
| Together AI | `together` | 聊天模型无折扣 | JSONL 文件，Together 批处理 API |
| Mistral | `mistral` | 50% | JSONL 文件，批处理任务 API |
| Cloudflare | `cloudflare` | 不适用 | 基于队列的异步处理 |

每个包注册两个工具：

- `<provider>_batch_submit` 发送请求并返回任务 id。除 Anthropic 和 xAI 外，每个批次只能使用一个模型。
- `<provider>_batch_job` 接受 `action` 参数：`list`、`status`、`results` 或 `cancel`。如果提供商会返回部分结果，已取消或已过期的批次会保留这些结果；OpenRouter 对已取消的批次不返回任何结果，除非该批次由 OpenAI 执行。

任务（包括提示词和结果）保存在工作目录下的 `.batch-store.json` 中。请不要将该文件纳入版本控制。

所有批处理客户端共用 `core` 提供的状态机、JSON 持久化存储和资格判定器。

### 厂商 SDK / ACP harness

Harness 适配器封装的是**厂商官方 SDK 或 ACP CLI**，并不替代 OMPv1 的聊天提供商。

| 厂商 | 官方接口 | Harness 包 |
|---|---|---|
| Anthropic | `@anthropic-ai/claude-agent-sdk` | `@omp-provider-capabilities/claude-code` |
| OpenAI Codex | `@openai/codex-sdk` | `@omp-provider-capabilities/codex` |
| Google ADK | `@google/adk` | `@omp-provider-capabilities/google-adk` |
| Microsoft | `@microsoft/copilot-sdk` | `@omp-provider-capabilities/copilot` |
| Meta Muse | `@muse-code/sdk` | `@omp-provider-capabilities/muse-code-harness` |
| OpenCode | `@opencode/sdk` | `@omp-provider-capabilities/opencode-harness` |
| xAI / DeepSeek / Kimi / Kiro / Kilo / Mistral Vibe | 厂商 ACP CLI | `grok-build`, `dsh`, `kimi-code`, `kiro-harness`, `kilo-code`, `mistral-vibe` |
| Google Antigravity | **OMPv1 原生**（不在本仓库） | — |

在适用的情况下，SDK 作为可选的 peer 依赖导入。

### ACP 协议适配器

`harness` 包提供共享的 ACP（Agent Client Protocol）客户端。每个基于 ACP 的 harness 都是单独的包：

| Harness 包 | 命令 | 协议 |
|---|---|---|
| `@omp-provider-capabilities/grok-build` | `grok agent stdio` | ACP (stdio) |
| `@omp-provider-capabilities/dsh` | `dsh acp` | ACP (stdio) |
| `@omp-provider-capabilities/kimi-code` | `kimi acp` | ACP (stdio) |
| `@omp-provider-capabilities/kiro-harness` | `kiro-cli acp` | ACP (stdio) |
| `@omp-provider-capabilities/kilo-code` | `kilo acp` | ACP (stdio) |
| `@omp-provider-capabilities/mistral-vibe` | `vibe-acp` | ACP (stdio) |

ACP 需要保持活动的 stdio 连接：它用于 IDE 或工具集成，不适合脱离父进程独立运行。无界面（headless）模式的替代方案见 [harness 页面](packages/harness.md)。

### 官方 MCP SDK

`core` 包使用官方的 `@modelcontextprotocol/sdk`（v1.32.2），支持 stdio、SSE 和 HTTP 传输，并借助 Zod 保证类型安全。

### 设置自动发现

大多数包都在 `package.json` 中声明 `omp.settings`，OMPv1 的插件设置界面（⌘,）会自动显示这些设置。core 中的 `settings-registry.ts` 提供编程访问接口，供斜杠命令和跨包配置使用。将 `*.enabled` 设为 `false` 后，下次启动 OMP 时相应的工具就不再注册。优先级从高到低为：环境变量 `OMP_PROVIDER_CAPABILITIES_<包>_<设置>`、项目的 `.omp/plugin-overrides.json`、OMP 的插件设置、`config.yml` 中的 `ompProviderCapabilities.<包>`。直接写在 `ompProviderCapabilities` 下的 `batch.enabled` 和 `harness.enabled` 可停用该类的所有包。`anonymous.<name>.enabled` 不会出现在该界面中，请在 `config.yml` 中或通过环境变量设置。

### 在自己的代码中使用代理循环

提供商包导出 `DeepSeekAgentSDK` 等类，用于运行多轮工具调用循环。工具调用、工具结果和推理内容会按提供商自己的格式传回；`result.history` 可以传给下一次运行，换用其他提供商也可以。Kiro、Junie 和 Devin 没有公开的聊天 API，因此它们的类会报告自己不可用。

## 提供商覆盖范围

| 提供商 | 提供商包 | 批处理 | 服务器工具 | Agent SDK | Harness 包 |
|---|---|---|---|---|---|
| Anthropic | `anthropic` | ✓ | Advisor Tool、Tool Search、Programmatic Tools（Watchdog 为 OMP 原生） | harness | `claude-code` |
| OpenAI | `openai` | ✓ | Code Interpreter / File Search | harness | `codex` |
| xAI | `xai` | ✓ | 代理式工具（非搜索） | harness | `grok-build` |
| OpenRouter | `openrouter` | ✓ | 以批处理为主 | — | — |
| Qwen | `qwen` | ✓ | — | — | — |
| Together AI | `together` | ✓ | — | — | — |
| Mistral | `mistral` | ✓ | Agents API | — | — |
| Cloudflare | `cloudflare` | ✓ 异步 | — | — | — |
| Microsoft | — | — | — | harness | `copilot` |
| Meta Muse | — | — | — | harness | `muse-code-harness` |
| OpenCode | — | — | — | harness | `opencode-harness` |
| DeepSeek DSH | — | — | — | ACP | `dsh` |
| Kimi Code | — | — | — | ACP | `kimi-code` |
| Kiro | — | — | — | ACP | `kiro-harness` |
| Kilo Code | — | — | — | ACP | `kilo-code` |
| Mistral Vibe | — | — | — | ACP (`vibe-acp`) | `mistral-vibe` |
| Google ADK | — | — | — | harness | `google-adk` |
| Google Antigravity | — | — | — | **OMP 原生** | — |

## 测试

```bash
bun install
bun test
```

运行测试（`bun test`）不需要真实的 API 凭据。

| 测试文件 | 覆盖内容 |
|---|---|
| `packages/core/tests/*.test.ts` | 批处理状态机、持久化、资格判定、能力 |
| `packages/harness/tests/harness.test.ts` | 驱动契约、类型、会话管理器 |
| `packages/harness/tests/protocol/acp.test.ts` | ACP 协议客户端、JSON-RPC 传输 |
| `packages/claude-code/tests/*.test.ts` | Claude Code harness 适配器 |
| `packages/codex/tests/*.test.ts` | Codex harness（`@openai/codex-sdk`） |
| `packages/google-adk/tests/*.test.ts` | Google ADK harness |
| `tests/agent-loops.test.ts` | 直接 HTTP 代理传回的工具调用和结果 |
| `tests/anonymous-providers*.test.ts` | 需主动开启、无需账号的提供商 |
| `packages/muse-code-harness/tests/*.test.ts` | Muse Code harness 适配器 |
| `packages/grok-build/tests/*.test.ts` | Grok Build ACP 适配器 |
| `packages/copilot/tests/*.test.ts` | Copilot harness 适配器 |

## 文档

- [能力矩阵](../../research/provider-capabilities/CAPABILITY_MATRIX.md)：完整的提供商能力分析
- [模块化架构](../../research/provider-capabilities/MODULAR_ARCHITECTURE.md)：包结构与设计
- [安装指南](INSTALLATION.md)：详细的安装说明
- [多语言文档](../README.md)：西班牙语（es、es-do）、葡萄牙语（pt、pt-br）、中文（zh）、日语（ja）、韩语（ko）、德语（de）和土耳其语（tr）译文

## 参与贡献

请参阅 [CONTRIBUTING.md](../../../CONTRIBUTING.md)（英文）。安全问题请[私下报告](../../../SECURITY.md)，不要提交到 issue。

## 许可证

[MIT](../../../LICENSE)
