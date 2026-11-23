# @omp-provider-capabilities/xai

Características del proveedor xAI para OMP: ejecución por lotes, herramientas agenticas y wrapper de Agent SDK.

## Características

- **API por Lotes**: `/v1/batches` con 20% de descuento de costo (compatible con OpenAI)
- **Herramientas Agenticas**: Web Search, X Search, Code Execution, Collections Search
- **Agent SDK**: Wrapper de `@xai-official/sdk` con fallback HTTP directo

## Instalación

Instalar vía el gestor de plugins de OMP:

```sh
omp plugin install @omp-provider-capabilities/xai
```

Instalar desde GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/xai
```

Enlazar un checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/xai
```

Cargar la fuente de la extensión para una invocación:

```sh
omp -e /path/to/omp-provider-capabilities/packages/xai/src/index.ts
```

## Licencia

MIT

