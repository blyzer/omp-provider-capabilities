# Installation Guide

This extension can be installed in **4 ways**, depending on your needs.

## Quick Start

The fastest way to get started from a local checkout:

```bash
cd /path/to/omp-provider-capabilities
bash scripts/install.sh user
```

This symlinks the **20 promoted extension packages** (batch providers + maker harnesses) into `~/.omp/agent/extensions/` where OMPv1 auto-discovers them.

`core` and `harness` are **libraries**. The script skips the import-only packages (`google`, `deepseek`, `kimi`, …), because OMPv1 already covers those providers, and `anonymous-providers`, which you install by name. Antigravity has no package here: OMPv1 supports it natively.

---

## Method 1: OMP Marketplace

The repository contains an OMP marketplace catalog at `.omp-plugin/marketplace.json`:

```bash
# Add this repository as a marketplace
omp plugin marketplace add blyzer/omp-provider-capabilities

# Browse available plugins
omp plugin discover omp-provider-capabilities

# Install a provider or harness adapter
omp plugin install anthropic@omp-provider-capabilities
omp plugin install claude-code@omp-provider-capabilities
```

### Available Marketplace Plugins

Promoted plugins only (batch providers + maker harnesses including `mistral-vibe`). Import-only packages and `anonymous-providers` are on npm but not in this catalog.

| Plugin | Description |
|---|---|
| `anthropic@…` … `cloudflare@…` | Batch / unique hosted-tool providers |
| `claude-code@…` `codex@…` `copilot@…` `google-adk@…` `muse-code-harness@…` `opencode-harness@…` | Official SDK harness adapters |
| `grok-build@…` `dsh@…` `kimi-code@…` `kiro-harness@…` `kilo-code@…` `mistral-vibe@…` | ACP harness adapters |

---

## Method 2: npm + omppackages.com (Recommended for Public Distribution)

Each package is published to npm. Once on npm, the packages automatically appear on [omppackages.com](https://omppackages.com) — the official OMP plugin catalog — within ~30 minutes. The catalog reads npm for packages with the keywords `omp-package`, `omp-plugin`, `omp-extension`, or `oh-my-pi`.

### Publish to npm

```bash
# Dry run — see what would be published
bash scripts/publish.sh

# Publish all packages
bash scripts/publish.sh publish

# Publish only one package
bash scripts/publish.sh publish anthropic
```

CI also publishes on push to `main` (`.github/workflows/publish.yml`) when `NPM_TOKEN` is set. Pull requests run the same workflow as a dry run, without the token.

### How omppackages.com discovers your package

The site scans npm every 30 minutes for packages with OMP-related keywords. Extension packages in this repository include the required keywords, so they appear automatically after publishing.

Package status on omppackages.com:
- **Built for omp** — Package has an OMP keyword
- **Works on omp** — At least one user reports it works
- **Broken on omp** — More users report broken than working
- **Tested by omp packages** — The catalog's automated test passed

### Install from npm or omppackages.com

```bash
# Install via OMP's plugin manager (fetches from npm)
omp plugin install @omp-provider-capabilities/anthropic
omp plugin install @omp-provider-capabilities/claude-code

# Or install via npm into OMP plugins directory
cd ~/.omp/plugins
npm install @omp-provider-capabilities/anthropic @omp-provider-capabilities/claude-code
```

The `omp.extensions` manifest in each **extension** package tells OMPv1 which TypeScript files to load. No compilation step is needed — OMPv1 loads `.ts` files directly via Bun.

---

## Method 3: Direct Symlink (Development & Local Use)

```bash
# Install all extension packages to user directory
bash scripts/install.sh user

# Install all to project directory
bash scripts/install.sh project

# Install only one package
bash scripts/install.sh anthropic user
bash scripts/install.sh claude-code user
```

### What the script does

1. Creates `~/.omp/agent/extensions/@omp-provider-capabilities-anthropic` → symlink to `packages/anthropic/`
2. Creates `~/.omp/agent/extensions/@omp-provider-capabilities-claude-code` → symlink to `packages/claude-code/`
3. And so on for each **extension** package (not `core` / `harness`)

OMPv1 discovers these directories, reads their `package.json` `omp.extensions` field, and loads the TypeScript extension files directly.

### Verify Installation

```bash
# Start OMP and check loaded extensions
omp /extensions

# Or check the directory
ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-*
```

---

## Method 4: One-shot load from source

```bash
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
omp -e /path/to/omp-provider-capabilities/packages/claude-code/src/index.ts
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
- **Node.js 20+** or **Bun** — For TypeScript execution

### Optional (for harness adapters)
- **Harness CLIs / SDKs** — The actual harness executables or peer SDKs (Claude Code, Codex, `dsh`, `grok`, etc.)

### Harness-specific requirements

| Harness package | Required |
|---|---|
| `claude-code` | `@anthropic-ai/claude-agent-sdk` / Claude Code |
| `codex` | `@openai/codex-sdk` |
| `google-adk` | `GOOGLE_GENAI_API_KEY` (`@google/adk` is installed with it) |
| `copilot` | `@microsoft/copilot-sdk` |
| `muse-code-harness` | `@muse-code/sdk` (+ `muse` CLI) |
| `opencode-harness` | `@opencode/sdk` |
| `grok-build` | `grok` CLI (ACP stdio) |
| `dsh` | `dsh` CLI (ACP stdio) |
| `kimi-code` | `kimi` CLI (ACP stdio) |
| `kiro-harness` | `kiro-cli` (ACP stdio) |
| `kilo-code` | `kilo` CLI (ACP stdio) |
| `mistral-vibe` | `vibe-acp` (Mistral Vibe ACP) |

Install a vendor SDK next to the plugins: run `cd ~/.omp/plugins` first, then `npm install`. `claude-code` also needs `ANTHROPIC_API_KEY`; being signed in to the CLI is not enough.

---

## Configuration

### User-level config

```yaml
# ~/.omp/agent/config.yml
extensions:
  - ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic
  - ~/.omp/agent/extensions/@omp-provider-capabilities-claude-code
```

### Project-level config

```yaml
# .omp/config.yml
extensions:
  - ./extensions/@omp-provider-capabilities-anthropic
```

### CLI flag

```bash
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

### Language

The packages can show their tool names, short status messages and notices in your language. English is the default. Restart OMP after a change:

```yaml
# ~/.omp/agent/config.yml
ompProviderCapabilities:
  ui:
    language: ja
```

`language` can be `es`, `pt`, `pt-br`, `zh`, `ja`, `ko`, `de` or `tr`. `auto` uses your terminal's language (`LC_ALL`, `LC_MESSAGES` or `LANG`). The environment variable `OMP_PROVIDER_CAPABILITIES_UI_LANGUAGE` does the same. OMP's own screens, the setting descriptions, the instructions for the model, batch results and errors from a provider stay in English.

Is your language missing? [Request it](https://github.com/blyzer/omp-provider-capabilities/issues/new?template=language_request.yml).

---

## Troubleshooting

### Extension not loading

1. Check OMP can find the extension:
   ```bash
   omp /extensions
   ```
2. Verify the symlink or path is correct:
   ```bash
   ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic/
   ```
3. Check the `omp.extensions` manifest:
   ```bash
   cat ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic/package.json | grep -A2 extensions
   ```
4. Confirm the module exports `export default function (pi) { … }` — libraries `core` and `harness` intentionally do not.

### TypeScript errors

OMPv1 loads `.ts` files directly via Bun. If you see TypeScript errors, ensure:
- The `@oh-my-pi/pi-coding-agent` peer dependency is satisfied by your OMP installation
- The extension file exports a default function

### Harness not found

The harness adapter checks for the CLI executable on PATH (ACP adapters) or the optional peer SDK. Ensure:
```bash
which claude  # For Claude Code
which codex   # For Codex
which dsh     # For DSH
```

---

## Uninstall

### Marketplace plugins
```bash
omp plugin uninstall anthropic@omp-provider-capabilities
omp plugin uninstall claude-code@omp-provider-capabilities
```

### npm packages
```bash
cd ~/.omp/plugins
npm uninstall @omp-provider-capabilities/anthropic @omp-provider-capabilities/claude-code
```

### Symlinked extensions
```bash
rm -rf ~/.omp/agent/extensions/@omp-provider-capabilities-*
```
