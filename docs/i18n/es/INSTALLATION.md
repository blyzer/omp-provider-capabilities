# Guía de instalación

## Inicio rápido

```bash
cd /path/to/omp-provider-capabilities
bash scripts/install.sh user
```

Enlaza las **18 extensiones promocionadas** a `~/.omp/agent/extensions/`.  
`core` y `harness` son **bibliotecas**. Los wrappers huecos y Antigravity **no** se instalan (nativo OMPv1 / deprecado — ver `19-native-first-cutover.md`).

## Marketplace

```bash
omp plugin marketplace add blyzer/omp-provider-capabilities
omp plugin discover omp-provider-capabilities
omp plugin install anthropic@omp-provider-capabilities
omp plugin install claude-code@omp-provider-capabilities
```

Plugins promocionados: proveedores batch (`anthropic`…`cloudflare`) + harnesses SDK/ACP (`claude-code`, `codex`, `copilot`, `muse-code-harness`, `opencode-harness`, `grok-build`, `dsh`, `kimi-code`, `kiro-harness`, `kilo-code`).

## npm + omppackages.com

```bash
omp plugin install @omp-provider-capabilities/anthropic
omp plugin install @omp-provider-capabilities/claude-code
```

Palabras clave: `omp-package`, `omp-plugin`, `omp-extension`, `oh-my-pi`.

## Symlink local

```bash
bash scripts/install.sh user
bash scripts/install.sh anthropic user
bash scripts/install.sh claude-code project
```

## Regla native-first

- Usar **SDK/API oficiales del fabricante** para agentes externos
- Preferir **capacidades nativas de OMPv1** (Advisor, web_search, auth, catálogo, Antigravity)
- No reinstalar lo que OMP ya posee

Detalle: [README](README.md) · [corte EN](../../research/provider-capabilities/19-native-first-cutover.md)
