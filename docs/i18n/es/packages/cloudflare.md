# @omp-provider-capabilities/cloudflare

Características del proveedor Cloudflare Workers AI para OMP: ejecución asíncrona por lotes vía API basada en cola.

## Características

- **API Asíncrona por Lotes**: Ejecución asíncrona basada en cola (`queueRequest: true` + poll)
- **Workers AI**: Inferencia de modelos serverless en la red de edge de Cloudflare
- **AI Gateway**: 129+ modelos a través de Cloudflare AI Gateway

## Instalación

Instalar vía el gestor de plugins de OMP:

```sh
omp plugin install @omp-provider-capabilities/cloudflare
```

Instalar desde GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/cloudflare
```

Enlazar un checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/cloudflare
```

Cargar la fuente de la extensión para una invocación:

```sh
omp -e /path/to/omp-provider-capabilities/packages/cloudflare/src/index.ts
```

## Licencia

MIT

