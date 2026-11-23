# @omp-provider-capabilities/openrouter

Características del proveedor OpenRouter para OMP: ejecución por lotes y herramientas del servidor.

## Características

- **API por Lotes**: `/v1/batches` con 50% de descuento de costo (compatible con OpenAI, multi-endpoint)
- **Herramientas del Servidor**: Shell, Web Search (beta)
- **640+ Modelos**: Acceso a una amplia gama de modelos a través de OpenRouter

## Instalación

Instalar vía el gestor de plugins de OMP:

```sh
omp plugin install @omp-provider-capabilities/openrouter
```

Instalar desde GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/openrouter
```

Enlazar un checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/openrouter
```

Cargar la fuente de la extensión para una invocación:

```sh
omp -e /path/to/omp-provider-capabilities/packages/openrouter/src/index.ts
```

## Licencia

MIT

