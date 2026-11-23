# @omp-provider-capabilities/devin

Adaptador de harness Devin AI (ACP + REST) e modelos SWE (SWE-2, SWE-1.7, Kevin-32B)

## Recursos

- Harness Devin AI (ACP + fallback REST)
- Metadados do modelo SWE
- Retomada de sessão

## Instalação

Instalar via gerenciador de plugins do OMP:

```sh
omp plugin install @omp-provider-capabilities/devin
```

Instalar do GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/devin
```

Linkar um checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/devin
```

Carregar a fonte da extensão para uma invocação:

```sh
omp -e /path/to/omp-provider-capabilities/packages/devin/src/index.ts
```

## Licença

MIT

