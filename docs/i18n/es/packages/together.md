# @omp-provider-capabilities/together

Características del proveedor Together AI para OMP: ejecución por lotes vía API compatible con OpenAI.

## Características

- **API por Lotes**: `/v1/batches` con 50% de descuento de costo (compatible con OpenAI)
- **Agregación de Modelos**: Acceso a una amplia gama de modelos de código abierto

## Instalación

Instalar vía el gestor de plugins de OMP:

```sh
omp plugin install @omp-provider-capabilities/together
```

Instalar desde GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/together
```

Enlazar un checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/together
```

Cargar la fuente de la extensión para una invocación:

```sh
omp -e /path/to/omp-provider-capabilities/packages/together/src/index.ts
```

## Licencia

MIT

