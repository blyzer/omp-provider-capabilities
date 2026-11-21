# Installation Guide

This extension can be installed in **4 ways**, depending on your needs.

## Quick Start

The fastest way to get started:

```bash
cd ~/repositories/omp-provider-capabilities/omp1
bash scripts/install.sh user
```

This symlinks all 11 packages to `~/.omp/agent/extensions/` where OMPv1 auto-discovers them.

---

## Method 1: OMP Marketplace (Recommended for Distribution)

The repository contains an OMP marketplace catalog at `.omp-plugin/marketplace.json`. After the repo is pushed to GitHub, users can install individual plugins:

```bash
# Add this repository as a marketplace
omp plugin marketplace add blyzer/omp-provider-capabilities

# Browse available plugins
omp plugin discover omp-provider-capabilities

# Install the harness orchestration plugin
omp plugin install harness@omp-provider-capabilities

# Install a specific provider
omp plugin install anthropic@omp-provider-capabilities
```

**Note:** The marketplace requires the repository to be on GitHub. Once PR #9 is merged and the `main` branch contains `.omp-plugin/marketplace.json`, this method becomes available.

### Available Marketplace Plugins

| Plugin | Description |
|---|---|
| `harness@omp-provider-capabilities` | Multi-harness orchestration (20 adapters, sandboxing) |
| `anthropic@omp-provider-capabilities` | Anthropic batch, Advisor, Tool Search |
| `openai@omp-provider-capabilities` | OpenAI batch, server-side tools |
| `xai@omp-provider-capabilities` | xAI batch, agentic tools |
| `openrouter@omp-provider-capabilities` | OpenRouter batch, server tools |
| `mistral@omp-provider-capabilities` | Mistral batch, Agents API |
| `qwen@omp-provider-capabilities` | Qwen/Alibaba batch |
| `together@omp-provider-capabilities` | Together AI batch |
| `cloudflare@omp-provider-capabilities` | Cloudflare Workers AI async batch |

---

## Method 2: npm + omppackages.com (Recommended for Public Distribution)

Each package is published to npm. Once on npm, the packages automatically appear on [omppackages.com](https://omppackages.com) — the official OMP plugin catalog — within 30 minutes. The catalog reads npm for packages with the keywords `omp-package`, `omp-plugin`, `omp-extension`, or `oh-my-pi`.

### Publish to npm

```bash
# Dry run — see what would be published
bash scripts/publish.sh

# Publish all packages
bash scripts/publish.sh publish

# Publish only the harness package
bash scripts/publish.sh publish harness
```

### How omppackages.com discovers your package

The site scans npm every 30 minutes for packages with OMP-related keywords. All 11 packages in this repository include the required keywords (`omp-package`, `omp-plugin`, `omp-extension`, `oh-my-pi`), so they appear automatically after publishing.

Package status on omppackages.com:
- **Built for omp** — Package has an OMP keyword
- **Works on omp** — At least one user reports it works
- **Broken on omp** — More users report broken than working
- **Tested by omp packages** — The catalog's automated test passed

### Install from npm or omppackages.com

Once published, users can browse [omppackages.com](https://omppackages.com) to find and install:

```bash
# Install via OMP's plugin manager (fetches from npm)
omp plugin install @omp-provider-capabilities/harness
omp plugin install @omp-provider-capabilities/anthropic

# Or install via npm into OMP plugins directory
cd ~/.omp/plugins
npm install @omp-provider-capabilities/harness @omp-provider-capabilities/anthropic
```

The `omp.extensions` manifest in each package tells OMPv1 exactly which TypeScript files to load as extensions. No compilation step is needed — OMPv1 loads `.ts` files directly via Bun.

---

## Method 3: Direct Symlink (Development & Local Use)

For development or local use without publishing, the install script creates symlinks from your OMP extensions directory to the source packages:

```bash
# Install all packages to user directory (~/.omp/agent/extensions/)
bash scripts/install.sh user

# Install all packages to project directory (.omp/extensions/)
bash scripts/install.sh project

# Install only the harness package
bash scripts/install.sh harness user

# Install only the anthropic provider
bash scripts/install.sh anthropic user
```

### What the script does

1. Creates `~/.omp/agent/extensions/@omp-provider-capabilities-harness` → symlink to `packages/harness/`
2. Creates `~/.omp/agent/extensions/@omp-provider-capabilities-anthropic` → symlink to `packages/anthropic/`
3. And so on for each package...

OMPv1 discovers these directories, reads their `package.json` `omp.extensions` field, and loads the TypeScript extension files directly.

### Verify Installation

```bash
# Start OMP and check loaded extensions
omp /extensions

# Or check the directory
ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-*
```

---

## How OMPv1 Loads Extensions

OMPv1 discovers extensions through **4 paths**:

| Priority | Source | Example |
|---|---|---|
| 1 | Auto-discovered (user) | `~/.omp/agent/extensions/` |
| 2 | Auto-discovered (project) | `<cwd>/.omp/extensions/` |
| 3 | Installed plugins | `~/.omp/plugins/node_modules/` |
| 4 | Explicit CLI flag | `omp -e /path/to/extension.ts` |

For each directory found, OMPv1:
1. Reads `package.json` → `omp.extensions` array (or `pi.extensions` for legacy)
2. Loads each entry as a TypeScript module via Bun
3. Calls the exported factory function with the `ExtensionAPI`

**No compilation is needed** — Bun handles TypeScript natively at runtime.

---

## System Requirements

### Required
- **OMPv1** — Installed and working (`omp --version`)
- **Node.js 18+** or **Bun** — For TypeScript execution

### Optional (for full harness orchestration)
- **OVNFS** — Copy-on-write filesystem isolation (included with OMPv1)
- **VibeMon/E2B** — MicroVM execution isolation (`stencil-hq/vibeemon` or `e2b.dev`)
- **Harness CLIs** — The actual harness executables (Claude Code, Codex, etc.)

### Harness-specific requirements

| Harness | Required |
|---|---|
| Claude Code | `claude` CLI installed |
| Codex App Server | `codex` CLI or App Server running |
| DSH (DeepSeek) | `dsh` CLI installed |
| Devin AI | `devin` CLI + `devin auth login` |
| OpenCode | `opencode` server running |
| Qwen Code | `qwen` CLI installed |
| Kiro | `kiro-cli` installed |
| Kilo Code | `kilo` CLI installed |
| Kimi Code | `kimi` CLI installed |
| Mistral Vibe | `vibe` CLI installed |
| Hermes Agent | `hermes` CLI + REST API |
| Xiaomi MiMo Code | `mimo` CLI installed |
| Command Code | `cmd` CLI installed |
| Cline | `cline` CLI installed |
| Cursor | `agent` CLI installed |
| Deep Agents | `dcode` CLI installed |
| fx | `fx` binary installed |
| GitHub Copilot | `copilot` CLI installed |
| Grok Build | `grok` CLI installed |

---

## Configuration

### User-level config

```yaml
# ~/.omp/agent/config.yml
extensions:
  - ~/.omp/agent/extensions/@omp-provider-capabilities-harness/src/extension.ts
```

### Project-level config

```yaml
# .omp/config.yml
extensions:
  - ./extensions/@omp-provider-capabilities-harness/src/extension.ts
```

### CLI flag

```bash
omp -e /path/to/omp-provider-capabilities/omp1/packages/harness/src/extension.ts
```

---

## Troubleshooting

### Extension not loading

1. Check OMP can find the extension:
   ```bash
   omp /extensions
   ```
2. Verify the symlink or path is correct:
   ```bash
   ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-harness/
   ```
3. Check the `omp.extensions` manifest:
   ```bash
   cat ~/.omp/agent/extensions/@omp-provider-capabilities-harness/package.json | grep -A2 extensions
   ```

### TypeScript errors

OMPv1 loads `.ts` files directly via Bun. If you see TypeScript errors, ensure:
- The `@oh-my-pi/pi-coding-agent` peer dependency is satisfied by your OMP installation
- The extension file exports a default function

### Harness not found

The harness adapter checks for the CLI executable on PATH. Ensure:
```bash
which claude  # For Claude Code
which codex   # For Codex
which dsh     # For DSH
```

---

## Uninstall

### Marketplace plugins
```bash
omp plugin uninstall harness@omp-provider-capabilities
```

### npm packages
```bash
cd ~/.omp/plugins
npm uninstall @omp-provider-capabilities/harness
```

### Symlinked extensions
```bash
rm -rf ~/.omp/agent/extensions/@omp-provider-capabilities-*
```
