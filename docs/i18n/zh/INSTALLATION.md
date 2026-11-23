# 安装指南

此扩展可以通过 **4 种方式** 安装，具体取决于你的需求。

## 快速开始

最快的开始方式：

```bash
cd ~/repositories/omp-provider-capabilities/omp1
bash scripts/install.sh user
```

这会将所有 19 个包符号链接到 `~/.omp/agent/extensions/`，OMPv1 会自动发现它们。

---

## 方法 1：OMP Marketplace（推荐用于分发）

仓库在 `.omp-plugin/marketplace.json` 中包含 OMP marketplace 目录。一旦仓库推送到 GitHub，用户可以安装单个插件：

```bash
# 添加此仓库为 marketplace
omp plugin marketplace add blyzer/omp-provider-capabilities

# 浏览可用插件
omp plugin discover omp-provider-capabilities

# 安装 harness 编排插件
omp plugin install harness@omp-provider-capabilities

# 安装特定提供商
omp plugin install anthropic@omp-provider-capabilities
```

**注意：** Marketplace 需要仓库在 GitHub 上。一旦 PR #9 合并且 `main` 分支包含 `.omp-plugin/marketplace.json`，此方法即可用。

### 可用 Marketplace 插件

| 插件 | 描述 |
|---|---|
| `harness@omp-provider-capabilities` | 多 harness 编排（23 个适配器，沙箱） |
| `anthropic@omp-provider-capabilities` | Anthropic 批量、Advisor、Tool Search |
| `openai@omp-provider-capabilities` | OpenAI 批量、服务端工具 |
| `xai@omp-provider-capabilities` | xAI 批量、智能体工具 |
| `openrouter@omp-provider-capabilities` | OpenRouter 批量、服务端工具 |
| `mistral@omp-provider-capabilities` | Mistral 批量、Agents API |
| `qwen@omp-provider-capabilities` | Qwen/Alibaba 批量 |
| `together@omp-provider-capabilities` | Together AI 批量 |
| `cloudflare@omp-provider-capabilities` | Cloudflare Workers AI 异步批量 |
| `google@omp-provider-capabilities` | Antigravity CLI、Gemini |
| `devin@omp-provider-capabilities` | Devin AI harness、SWE 模型 |
| `deepseek@omp-provider-capabilities` | DSH harness、DeepSeek 模型 |
| `kimi@omp-provider-capabilities` | Kimi Code harness |
| `kiro@omp-provider-capabilities` | Kiro harness |
| `kilo@omp-provider-capabilities` | Kilo Code harness |
| `meta@omp-provider-capabilities` | Muse Code harness |
| `junie@omp-provider-capabilities` | JetBrains Junie |
| `keychain@omp-provider-capabilities` | macOS Keychain 适配器 |
| `core@omp-provider-capabilities` | 共享基础设施 |

---

## 方法 2：npm + omppackages.com（推荐用于公共分发）

每个包都发布到 npm。一旦在 npm 上，包会自动出现在 [omppackages.com](https://omppackages.com) — OMP 官方插件目录 — 30 分钟内。目录扫描带有 `omp-package`、`omp-plugin`、`omp-extension` 或 `oh-my-pi` 关键词的 npm 包。

### 发布到 npm

```bash
# 试运行 — 查看将发布的内容
bash scripts/publish.sh

# 发布所有包
bash scripts/publish.sh publish

# 仅发布 harness 包
bash scripts/publish.sh publish harness
```

### omppackages.com 如何发现你的包

该站点每 30 分钟扫描一次 npm，查找带有 OMP 相关关键词的包。本仓库中的所有 19 个包都包含所需关键词（`omp-package`、`omp-plugin`、`omp-extension`、`oh-my-pi`），因此发布后会自动出现。

omppackages.com 上的包状态：
- **Built for omp** — 包具有 OMP 关键词
- **Works on omp** — 至少一个用户报告可用
- **Broken on omp** — 更多用户报告损坏而非可用
- **Tested by omp packages** — 目录自动化测试通过

### 从 npm 或 omppackages.com 安装

发布后，用户可以浏览 [omppackages.com](https://omppackages.com) 查找和安装：

```bash
# 通过 OMP 插件管理器安装（从 npm 获取）
omp plugin install @omp-provider-capabilities/harness
omp plugin install @omp-provider-capabilities/anthropic

# 或通过 npm 安装到 OMP 插件目录
cd ~/.omp/plugins
npm install @omp-provider-capabilities/harness @omp-provider-capabilities/anthropic
```

每个包中的 `omp.extensions` 清单告诉 OMPv1 确切加载哪些 TypeScript 文件作为扩展。不需要编译步骤 — OMPv1 通过 Bun 直接加载 `.ts` 文件。

---

## 方法 3：直接符号链接（开发和本地使用）

用于开发或不发布的本地使用，安装脚本从 OMP 扩展目录创建到源包的符号链接：

```bash
# 安装所有包到用户目录 (~/.omp/agent/extensions/)
bash scripts/install.sh user

# 安装所有包到项目目录 (.omp/extensions/)
bash scripts/install.sh project

# 仅安装 harness 包
bash scripts/install.sh harness user

# 仅安装 anthropic 提供商
bash scripts/install.sh anthropic user
```

### 脚本做了什么

1. 创建 `~/.omp/agent/extensions/@omp-provider-capabilities-harness` → 符号链接到 `packages/harness/`
2. 创建 `~/.omp/agent/extensions/@omp-provider-capabilities-anthropic` → 符号链接到 `packages/anthropic/`
3. 依此类推每个包...

OMPv1 发现这些目录，读取 `package.json` 中的 `omp.extensions` 字段，直接加载 TypeScript 扩展文件。

### 验证安装

```bash
# 启动 OMP 并检查已加载扩展
omp /extensions

# 或检查目录
ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-*
```

---

## OMPv1 如何加载扩展

OMPv1 通过 **4 条路径** 发现扩展：

| 优先级 | 来源 | 示例 |
|---|---|---|
| 1 | 自动发现（用户） | `~/.omp/agent/extensions/` |
| 2 | 自动发现（项目） | `<cwd>/.omp/extensions/` |
| 3 | 已安装插件 | `~/.omp/plugins/node_modules/` |
| 4 | 显式 CLI 标志 | `omp -e /path/to/extension.ts` |

对于每个找到的目录，OMPv1：
1. 读取 `package.json` → `omp.extensions` 数组（或 `pi.extensions` 用于遗留）
2. 通过 Bun 将每个条目加载为 TypeScript 模块
3. 使用 `ExtensionAPI` 调用导出的工厂函数

**不需要编译** — Bun 在运行时原生处理 TypeScript。

---

## 系统要求

### 必需
- **OMPv1** — 已安装并运行（`omp --version`）
- **Node.js 18+** 或 **Bun** — 用于 TypeScript 执行

### 可选（用于完整 harness 编排）
- **OVNFS** — 写时复制文件系统隔离（随 OMPv1 包含）
- **VibeMon/E2B** — 微 VM 执行隔离（`stencil-hq/vibeemon` 或 `e2b.dev`）
- **Harness CLIs** — 实际的 harness 可执行文件（Claude Code、Codex 等）

### Harness 特定要求

| Harness | 必需 |
|---|---|
| Claude Code | 已安装 `claude` CLI |
| Codex App Server | 已安装 `codex` CLI 或 App Server 运行中 |
| DSH (DeepSeek) | 已安装 `dsh` CLI |
| Devin AI | 已安装 `devin` CLI + `devin auth login` |
| OpenCode | `opencode` 服务器运行中 |
| Qwen Code | 已安装 `qwen` CLI |
| Kiro | 已安装 `kiro-cli` |
| Kilo Code | 已安装 `kilo` CLI |
| Kimi Code | 已安装 `kimi` CLI |
| Mistral Vibe | 已安装 `vibe` CLI |
| Hermes Agent | 已安装 `hermes` CLI + REST API |
| Xiaomi MiMo Code | 已安装 `mimo` CLI |
| Command Code | 已安装 `cmd` CLI |
| Cline | 已安装 `cline` CLI |
| Cursor | 已安装 `agent` CLI |
| Deep Agents | 已安装 `dcode` CLI |
| fx | 已安装 `fx` 二进制 |
| GitHub Copilot | 已安装 `copilot` CLI |
| Grok Build | 已安装 `grok` CLI |
| Antigravity CLI | 已安装 `agy` CLI |
| Meta Muse Code | 已安装 `muse` CLI |
| JetBrains Junie | 已安装 `junie` CLI |

---

## 配置

### 用户级配置

```yaml
# ~/.omp/agent/config.yml
extensions:
  - ~/.omp/agent/extensions/@omp-provider-capabilities-harness/src/extension.ts
```

### 项目级配置

```yaml
# .omp/config.yml
extensions:
  - ./extensions/@omp-provider-capabilities-harness/src/extension.ts
```

### CLI 标志

```bash
omp -e /path/to/omp-provider-capabilities/omp1/packages/harness/src/extension.ts
```

---

## 故障排除

### 扩展未加载

1. 检查 OMP 是否能找到扩展：
   ```bash
   omp /extensions
   ```
2. 验证符号链接或路径是否正确：
   ```bash
   ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-harness/
   ```
3. 检查 `omp.extensions` 清单：
   ```bash
   cat ~/.omp/agent/extensions/@omp-provider-capabilities-harness/package.json | grep -A2 extensions
   ```

### TypeScript 错误

OMPv1 通过 Bun 直接加载 `.ts` 文件。如果看到 TypeScript 错误，请确保：
- `@oh-my-pi/pi-coding-agent` peer 依赖已被 OMP 安装满足
- 扩展文件导出默认函数

### Harness 未找到

harness 适配器检查 PATH 中的 CLI 可执行文件。确保：
```bash
which claude  # 对于 Claude Code
which codex   # 对于 Codex
which dsh     # 对于 DSH
```

---

## 卸载

### Marketplace 插件
```bash
omp plugin uninstall harness@omp-provider-capabilities
```

### npm 包
```bash
cd ~/.omp/plugins
npm uninstall @omp-provider-capabilities/harness
```

### 符号链接扩展
```bash
rm -rf ~/.omp/agent/extensions/@omp-provider-capabilities-*
```
