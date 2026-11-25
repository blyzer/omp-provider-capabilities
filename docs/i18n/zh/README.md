# OMP Provider Capabilities

面向 OMPv1 的 **OMP External Agents**：使用厂商官方 SDK/ACP 的 harness，以及提供商 **batch** API。优先使用 OMPv1 原生能力（Advisor、web_search、auth、目录、Antigravity）——见 [`19-native-first-cutover.md`](../../research/provider-capabilities/19-native-first-cutover.md)。

**树内 29 个包** · **推广安装 18 个扩展** · **core + harness 库** · **`bun test`**

## 包

### 基础设施

| Package | 说明 |
|---|---|
| [`core`](packages/core.md) | 库：batch 状态机、持久化、资格判定、能力注册 |
| [`harness`](packages/harness.md) | 库：HarnessDriver、会话、ACP 客户端、JSON-RPC |

### 推广的提供商包

| Package | 说明 |
|---|---|
| [`anthropic`](packages/anthropic.md) | Message Batches、Tool Search（Advisor = OMPv1 原生） |
| [`openai`](packages/openai.md) | Batch、Code Interpreter / File Search |
| [`xai`](packages/xai.md) | Batch + 代理工具（不替代 web_search） |
| [`openrouter`](packages/openrouter.md) / [`qwen`](packages/qwen.md) / [`together`](packages/together.md) / [`mistral`](packages/mistral.md) / [`cloudflare`](packages/cloudflare.md) | Batch |
| `google` … `junie` | **不推广** — OMPv1 已有目录/流式能力 |

### 推广的 harness 适配器

| Package | SDK / 协议 |
|---|---|
| [`claude-code`](packages/claude-code.md) | `@anthropic-ai/claude-agent-sdk` |
| [`codex`](packages/codex.md) | `@openai/codex-sdk` |
| [`google-adk`](packages/google-adk.md) | `@google/adk`（不是 Antigravity） |
| ~~`antigravity`~~ | **已弃用** — Antigravity 为 OMPv1 原生；ADK → `google-adk` |
| [`copilot`](packages/copilot.md) | `@microsoft/copilot-sdk` |
| [`muse-code-harness`](packages/muse-code-harness.md) | `@muse-code/sdk` |
| [`opencode-harness`](packages/opencode-harness.md) | `@opencode/sdk` |
| [`grok-build`](packages/grok-build.md)、[`dsh`](packages/dsh.md)、[`kimi-code`](packages/kimi-code.md)、[`kiro-harness`](packages/kiro-harness.md)、[`kilo-code`](packages/kilo-code.md) | 厂商 ACP CLI |

## 安装

```bash
omp plugin install @omp-provider-capabilities/anthropic
omp plugin install @omp-provider-capabilities/claude-code
bash scripts/install.sh user
```

详见 [INSTALLATION.md](INSTALLATION.md)。

## 命名

- 产品定位：**OMP External Agents**
- 当前 npm scope：`@omp-provider-capabilities/*`
- 可选未来重命名：`@omp-external-agents/*`

## 文档

- [索引](INDEX.md) · [安装](INSTALLATION.md) · [native-first 切换](../../research/provider-capabilities/19-native-first-cutover.md) · [i18n](../README.md)

## 许可证

MIT
