# @omp-provider-capabilities/qwen

Características del proveedor Qwen (Alibaba/Dashscope) para OMP: ejecución por lotes vía API compatible con OpenAI.

## Características

- **API por Lotes**: `/v1/batches` con 50% de descuento de costo (compatible con OpenAI)
- **Contexto 256K**: Ventana de contexto extendida para trabajos por lotes
- **Integración Dashscope**: Soporte nativo para la plataforma Dashscope de Alibaba Cloud

## Instalación

Instalar vía el gestor de plugins de OMP:

```sh
omp plugin install @omp-provider-capabilities/qwen
```

Instalar desde GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/qwen
```

Enlazar un checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/qwen
```

Cargar la fuente de la extensión para una invocación:

```sh
omp -e /path/to/omp-provider-capabilities/packages/qwen/src/index.ts
```

## Licencia

MIT

