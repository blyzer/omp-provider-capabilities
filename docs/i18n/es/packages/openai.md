# @omp-provider-capabilities/openai

Características del proveedor OpenAI para OMP: ejecución por lotes, herramientas del lado del servidor y wrapper de Agent SDK.

## Características

- **API por Lotes**: `/v1/batches` con 50% de descuento de costo
- **Herramientas del Lado del Servidor**: Code Interpreter, Web Search, File Search
- **Agent SDK**: Wrapper de `@openai/agents` con fallback HTTP directo

## Instalación

Instalar vía el gestor de plugins de OMP:

```sh
omp plugin install @omp-provider-capabilities/openai
```

Instalar desde GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/openai
```

Enlazar un checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/openai
```

Cargar la fuente de la extensión para una invocación:

```sh
omp -e /path/to/omp-provider-capabilities/packages/openai/src/index.ts
```

## Licencia

MIT

