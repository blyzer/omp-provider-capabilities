# @omp-provider-capabilities/kimi

Adaptador de harness Kimi Code (CLI + ACP) y modelos Kimi (K2, K2.7-Code)

## Características

- Harness Kimi Code (CLI + ACP)
- Metadatos del modelo Kimi
- Reanudación de sesión

## Instalación

Instalar vía el gestor de plugins de OMP:

```sh
omp plugin install @omp-provider-capabilities/kimi
```

Instalar desde GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/kimi
```

Enlazar un checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/kimi
```

Cargar la fuente de la extensión para una invocación:

```sh
omp -e /path/to/omp-provider-capabilities/packages/kimi/src/index.ts
```

## Licencia

MIT

