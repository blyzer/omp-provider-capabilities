# @omp-provider-capabilities/anthropic

Características del proveedor Anthropic para OMP: ejecución por lotes, herramientas HTTP directas y wrapper de Agent SDK.

## Características

- **API por Lotes**: `/v1/message_batches` con 50% de descuento de costo
- **Herramientas HTTP Directas**: Advisor Tool, Tool Search, Programmatic Tools
- **Agent SDK**: Wrapper de `@anthropic-ai/claude-agent-sdk` con fallback HTTP directo

## Instalación

Instalar vía el gestor de plugins de OMP:

```sh
omp plugin install @omp-provider-capabilities/anthropic
```

Instalar desde GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/anthropic
```

Enlazar un checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/anthropic
```

Cargar la fuente de la extensión para una invocación:

```sh
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

## Licencia

MIT

