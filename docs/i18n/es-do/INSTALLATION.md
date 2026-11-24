# Guía de instalación

## Arranque rápido

```bash
cd /path/to/omp-provider-capabilities
bash scripts/install.sh user
```

Eso enlaza las **18 extensiones promocionadas** en `~/.omp/agent/extensions/`.  
`core` y `harness` son **librerías**. Los wrappers vacíos y Antigravity **no** se instalan (ya vienen en OMPv1 / deprecados — mira `19-native-first-cutover.md`).

## Marketplace

```bash
omp plugin marketplace add blyzer/omp-provider-capabilities
omp plugin install anthropic@omp-provider-capabilities
omp plugin install claude-code@omp-provider-capabilities
```

## npm + omppackages.com

```bash
omp plugin install @omp-provider-capabilities/anthropic
omp plugin install @omp-provider-capabilities/claude-code
```

## Regla

SDK/API oficiales del fabricante para agentes externos; lo nativo de OMPv1 primero (Advisor, web_search, Antigravity, etc.).

Más: [README](README.md) · [corte](../../research/provider-capabilities/19-native-first-cutover.md)
