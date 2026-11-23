# @omp-provider-capabilities/mistral

Características del proveedor Mistral para OMP: ejecución por lotes, Agents API y wrapper de Agent SDK.

## Características

- **API por Lotes**: `/v1/batches` con 50% de descuento de costo (compatible con OpenAI)
- **Agents API**: Code Execution, Web Search, Image Generation, integración MCP
- **Agent SDK**: Wrapper de `@mistralai/mistralai` con fallback HTTP directo

## Instalación

Instalar vía el gestor de plugins de OMP:

```sh
omp plugin install @omp-provider-capabilities/mistral
```

Instalar desde GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/mistral
```

Enlazar un checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/mistral
```

Cargar la fuente de la extensión para una invocación:

```sh
omp -e /path/to/omp-provider-capabilities/packages/mistral/src/index.ts
```

## Licencia

MIT

