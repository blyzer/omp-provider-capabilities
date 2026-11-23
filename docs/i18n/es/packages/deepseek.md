# @omp-provider-capabilities/deepseek

Adaptador de harness DeepSeek DSH y modelos DeepSeek (V3, R1, V4-Pro)

## Características

- Adaptador de harness DSH (ACP + headless)
- Metadatos del modelo DeepSeek
- Soporte de API por lotes

## Instalación

Instalar vía el gestor de plugins de OMP:

```sh
omp plugin install @omp-provider-capabilities/deepseek
```

Instalar desde GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/deepseek
```

Enlazar un checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/deepseek
```

Cargar la fuente de la extensión para una invocación:

```sh
omp -e /path/to/omp-provider-capabilities/packages/deepseek/src/index.ts
```

## Licencia

MIT

