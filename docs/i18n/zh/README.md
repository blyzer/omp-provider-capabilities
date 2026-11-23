# OMP 提供商能力和批量执行

本仓库包含 OhMyPi (OMP) 的扩展，提供提供商原生功能、批量执行、凭证解析和能力注册表。

## 结构

| 目录 | 版本 | 语言 | 状态 |
|---|---|---|---|
| `omp1/` | OMPv1 | TypeScript | 当前实现 |
| `omp2/` | OMPv2 | Python | 额外扩展 |

## 功能

- **提供商能力注册表** — 跟踪提供商特定功能、模型兼容性、Beta 状态和已知不兼容项。
- **批量执行** — Anthropic Message Batches 和 OpenAI Batch API 集成，支持持久状态。
- **凭证解析** — 多源凭证解析，安全处理密钥。
- **Beta 功能** — Anthropic Beta 功能配置（Advisor、Tool Search、Programmatic Tools）。
- **命令和工具** — LLM 可调用的工具，用于批量管理和提供商信息。
- **Harness 编排** — 23 个适配器，通过统一接口控制 AI 编码代理。
- **沙箱隔离** — 4 个沙箱提供商（JustBash、OVNFS、Vercel、E2B/VibeMon）。
- **AI SDK 兼容性** — `AISDKHarnessAgent` 包装器，支持 React `useChat` hooks 和 UI 渲染。

## 参考

- OMP 仓库：`~/repositories/omp/` (oh-my-pi, commit `0831a640c8`)
- 能力矩阵：`omp2/docs/research/provider-capabilities/CAPABILITY_MATRIX.md`
- RFC A：统一扩展配置 — `omp2/docs/research/provider-capabilities/RFC_A.md`
- RFC B：原生批量 API — `omp2/docs/research/provider-capabilities/RFC_B.md`
