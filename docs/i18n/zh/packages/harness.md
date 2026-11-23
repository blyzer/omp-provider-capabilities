# @omp-provider-capabilities/harness

多 harness 编排，用于 AI 编码代理运行时。通过统一接口控制 23 个 AI 编码代理，支持沙箱执行和 AI SDK 兼容性。

## 功能

- **23 个 Harness 适配器**: Claude Code、Codex、OMP/Pi、DSH、Devin、Qwen Code、Kiro、Kilo Code、Kimi Code、Mistral Vibe、Hermes Agent、Xiaomi MiMo Code、Command Code、OpenCode、Cline、Cursor、Deep Agents、fx、GitHub Copilot、Grok Build、Meta Muse Code、JetBrains Junie、Antigravity CLI
- **沙箱执行**: 4 个沙箱提供商 — JustBash（进程内）、OVNFS（写时复制文件系统）、Vercel Sandbox、E2B/VibeMon（微 VM）
- **AI SDK 兼容性**: `AISDKHarnessAgent` 包装器，支持 React `useChat` hooks 和 UI 渲染
- **会话管理**: 持久会话，支持事件标准化、使用跟踪和恢复
- **基于能力的选择**: 基于协议、能力和偏好的确定性 harness 选择

## 安装

通过 OMP 插件管理器安装：

```sh
omp plugin install @omp-provider-capabilities/harness
```

从 GitHub 安装：

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/harness
```

链接本地 checkout：

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/harness
```

加载扩展源用于单次调用：

```sh
omp -e /path/to/omp-provider-capabilities/packages/harness/src/index.ts
```

## 许可证

MIT

