# @omp-provider-capabilities/devin

Adaptador de harness Devin AI (ACP + REST) y modelos SWE (SWE-2, SWE-1.7, Kevin-32B)

## Características

- Harness Devin AI (ACP + respaldo REST)
- Metadatos del modelo SWE
- Reanudación de sesión

## Instalación

Instalar vía el gestor de plugins de OMP:

```sh
omp plugin install @omp-provider-capabilities/devin
```

Instalar desde GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/devin
```

Enlazar un checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/devin
```

Cargar la fuente de la extensión para una invocación:

```sh
omp -e /path/to/omp-provider-capabilities/packages/devin/src/index.ts
```

## Licencia

MIT

