# Guia de instalação

## Início rápido

```bash
cd /path/to/omp-provider-capabilities
bash scripts/install.sh user
```

Liga as **18 extensões promovidas** em `~/.omp/agent/extensions/`.  
`core` e `harness` são **bibliotecas**. Wrappers ocos e Antigravity **não** são instalados (nativo OMPv1 / descontinuado — ver `19-native-first-cutover.md`).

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

## Regra native-first

Usar SDK/API oficiais do fabricante para agentes externos; preferir capacidades nativas do OMPv1 (Advisor, web_search, auth, catálogo, Antigravity).

Ver: [README](README.md) · [corte](../../research/provider-capabilities/19-native-first-cutover.md)
