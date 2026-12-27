# 安装指南

本扩展有 **4 种安装方式**，可根据需要选择。

## 快速开始

如果已有本地检出的代码，最快的方式是：

```bash
cd /path/to/omp-provider-capabilities
bash scripts/install.sh user
```

该命令会把 **20 个推荐安装的扩展包**（批处理提供商 + 厂商 harness）以符号链接的形式放入 `~/.omp/agent/extensions/`，OMPv1 会自动发现它们。

`core` 和 `harness` 是**库**。脚本会跳过仅供导入的包（`google`、`deepseek`、`kimi` 等），因为 OMPv1 已覆盖这些提供商；也会跳过 `anonymous-providers`，它需要按名称单独安装。本仓库没有 Antigravity 包，因为 OMPv1 已原生支持它。

---

## 方式一：OMP Marketplace

仓库在 `.omp-plugin/marketplace.json` 中提供了 OMP marketplace 目录：

```bash
# 将本仓库添加为 marketplace
omp plugin marketplace add blyzer/omp-provider-capabilities

# 浏览可用插件
omp plugin discover omp-provider-capabilities

# 安装提供商或 harness 适配器
omp plugin install anthropic@omp-provider-capabilities
omp plugin install claude-code@omp-provider-capabilities
```

### Marketplace 中的可用插件

目录只包含推荐安装的插件（批处理提供商 + 厂商 harness，包括 `mistral-vibe`）。仅供导入的包和 `anonymous-providers` 已发布到 npm，但不在此目录中。

| 插件 | 说明 |
|---|---|
| `anthropic@…` … `cloudflare@…` | 提供批处理或独有托管工具的提供商 |
| `claude-code@…` `codex@…` `copilot@…` `google-adk@…` `muse-code-harness@…` `opencode-harness@…` | 官方 SDK harness 适配器 |
| `grok-build@…` `dsh@…` `kimi-code@…` `kiro-harness@…` `kilo-code@…` `mistral-vibe@…` | ACP harness 适配器 |

---

## 方式二：npm + omppackages.com（推荐用于公开分发）

每个包都会发布到 npm。发布后约 30 分钟内，这些包会自动出现在官方 OMP 插件目录 [omppackages.com](https://omppackages.com) 上。该目录会从 npm 读取带有 `omp-package`、`omp-plugin`、`omp-extension` 或 `oh-my-pi` 关键字的包。

### 发布到 npm

```bash
# 试运行：查看将要发布的内容
bash scripts/publish.sh

# 发布所有包
bash scripts/publish.sh publish

# 只发布一个包
bash scripts/publish.sh publish anthropic
```

设置了 `NPM_TOKEN` 时，推送到 `main` 也会触发 CI 发布（`.github/workflows/publish.yml`）。拉取请求会以试运行方式执行同一工作流，不使用令牌。

### omppackages.com 如何发现你的包

该网站每 30 分钟扫描一次 npm，查找带有 OMP 相关关键字的包。本仓库的扩展包已包含所需关键字，因此发布后会自动出现。

omppackages.com 上的包状态：
- **Built for omp**：包带有 OMP 关键字
- **Works on omp**：至少有一位用户反馈可以正常使用
- **Broken on omp**：反馈无法使用的用户多于反馈可用的用户
- **Tested by omp packages**：通过了该目录的自动化测试

### 从 npm 或 omppackages.com 安装

```bash
# 通过 OMP 的插件管理器安装（从 npm 获取）
omp plugin install @omp-provider-capabilities/anthropic
omp plugin install @omp-provider-capabilities/claude-code

# 或用 npm 安装到 OMP 插件目录
cd ~/.omp/plugins
npm install @omp-provider-capabilities/anthropic @omp-provider-capabilities/claude-code
```

每个**扩展**包中的 `omp.extensions` 清单会告诉 OMPv1 要加载哪些 TypeScript 文件。无需编译，OMPv1 会通过 Bun 直接加载 `.ts` 文件。

---

## 方式三：直接创建符号链接（开发和本地使用）

```bash
# 将所有扩展包安装到用户目录
bash scripts/install.sh user

# 全部安装到项目目录
bash scripts/install.sh project

# 只安装一个包
bash scripts/install.sh anthropic user
bash scripts/install.sh claude-code user
```

### 脚本做了什么

1. 创建 `~/.omp/agent/extensions/@omp-provider-capabilities-anthropic` → 指向 `packages/anthropic/` 的符号链接
2. 创建 `~/.omp/agent/extensions/@omp-provider-capabilities-claude-code` → 指向 `packages/claude-code/` 的符号链接
3. 对其余每个**扩展**包执行同样的操作（不包括 `core` / `harness`）

OMPv1 会发现这些目录，读取其中 `package.json` 的 `omp.extensions` 字段，并直接加载 TypeScript 扩展文件。

### 验证安装

```bash
# 启动 OMP 并查看已加载的扩展
omp /extensions

# 或查看目录
ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-*
```

---

## 方式四：从源码单次加载

```bash
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
omp -e /path/to/omp-provider-capabilities/packages/claude-code/src/index.ts
```

---

## OMPv1 如何加载扩展

OMPv1 通过 **4 条路径**发现扩展：

| 优先级 | 来源 | 示例 |
|---|---|---|
| 1 | 自动发现（用户级） | `~/.omp/agent/extensions/` |
| 2 | 自动发现（项目级） | `<cwd>/.omp/extensions/` |
| 3 | 已安装的插件 | `~/.omp/plugins/node_modules/` |
| 4 | 显式的 CLI 参数 | `omp -e /path/to/extension.ts` |

对于找到的每个目录，OMPv1 会：
1. 读取 `package.json` → `omp.extensions` 数组（旧版为 `pi.extensions`）
2. 通过 Bun 将每个入口作为 TypeScript 模块加载
3. 传入 `ExtensionAPI`，调用模块导出的工厂函数

**无需编译**：Bun 在运行时原生支持 TypeScript。

---

## 系统要求

### 必需
- **OMPv1**：已安装且可正常运行（`omp --version`）
- **Node.js 20+** 或 **Bun**：用于执行 TypeScript

### 可选（用于 harness 适配器）
- **Harness CLI / SDK**：实际的 harness 可执行文件或 peer SDK（Claude Code、Codex、`dsh`、`grok` 等）

### 各 harness 的要求

| Harness 包 | 所需组件 |
|---|---|
| `claude-code` | `@anthropic-ai/claude-agent-sdk`（以及 `ANTHROPIC_API_KEY`） |
| `codex` | `@openai/codex-sdk` |
| `google-adk` | `@google/adk`（以及 `GOOGLE_GENAI_API_KEY`） |
| `copilot` | `@microsoft/copilot-sdk` |
| `muse-code-harness` | `@muse-code/sdk`（以及 `muse` CLI） |
| `opencode-harness` | `@opencode/sdk` |
| `grok-build` | `grok` CLI（ACP stdio） |
| `dsh` | `dsh` CLI（ACP stdio） |
| `kimi-code` | `kimi` CLI（ACP stdio） |
| `kiro-harness` | `kiro-cli`（ACP stdio） |
| `kilo-code` | `kilo` CLI（ACP stdio） |
| `mistral-vibe` | `vibe-acp`（Mistral Vibe ACP） |

`google-adk` 会自动安装 `@google/adk`。其他 SDK 需要自行安装：先执行 `cd ~/.omp/plugins`，再在该目录中运行 `npm install <SDK>`，否则插件找不到它。

---

## 配置

### 用户级配置

```yaml
# ~/.omp/agent/config.yml
extensions:
  - ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic
  - ~/.omp/agent/extensions/@omp-provider-capabilities-claude-code
```

### 项目级配置

```yaml
# .omp/config.yml
extensions:
  - ./extensions/@omp-provider-capabilities-anthropic
```

### CLI 参数

```bash
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

### 语言

各包可以用你的语言显示工具名称、简短的状态消息和通知。默认使用英语。更改后请重启 OMP：

```yaml
# ~/.omp/agent/config.yml
ompProviderCapabilities:
  ui:
    language: zh
```

`language` 可以是 `es`、`pt`、`pt-br`、`zh`、`ja`、`ko`、`de` 或 `tr`。`auto` 使用终端的语言（`LC_ALL`、`LC_MESSAGES` 或 `LANG`）。环境变量 `OMP_PROVIDER_CAPABILITIES_UI_LANGUAGE` 作用相同。OMP 自身的界面、设置说明、给模型的指令、批处理结果以及提供商返回的错误仍为英语。

没有你的语言？[提交请求](https://github.com/blyzer/omp-provider-capabilities/issues/new?template=language_request.yml)。

---

## 故障排查

### 扩展未加载

1. 检查 OMP 能否找到扩展：
   ```bash
   omp /extensions
   ```
2. 确认符号链接或路径正确：
   ```bash
   ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic/
   ```
3. 检查 `omp.extensions` 清单：
   ```bash
   cat ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic/package.json | grep -A2 extensions
   ```
4. 确认模块导出了 `export default function (pi) { … }`。`core` 和 `harness` 是库，有意不导出该函数。

### TypeScript 错误

OMPv1 通过 Bun 直接加载 `.ts` 文件。如果出现 TypeScript 错误，请确认：
- 你安装的 OMP 满足 `@oh-my-pi/pi-coding-agent` 这一 peer 依赖
- 扩展文件导出了默认函数

### 找不到 harness

Harness 适配器会在 PATH 中查找 CLI 可执行文件（ACP 适配器），或查找可选的 peer SDK。请检查：
```bash
which claude  # Claude Code
which codex   # Codex
which dsh     # DSH
```

---

## 卸载

### Marketplace 插件
```bash
omp plugin uninstall anthropic@omp-provider-capabilities
omp plugin uninstall claude-code@omp-provider-capabilities
```

### npm 包
```bash
cd ~/.omp/plugins
npm uninstall @omp-provider-capabilities/anthropic @omp-provider-capabilities/claude-code
```

### 以符号链接安装的扩展
```bash
rm -rf ~/.omp/agent/extensions/@omp-provider-capabilities-*
```
