# @omp-provider-capabilities/keychain

Adaptador de credenciais macOS Keychain para capacidades de provedores do OMP.

## Recursos

- **Swift Security.framework**: Acesso nativo ao macOS Keychain via Swift
- **Fallback Security CLI**: Fallback automático para a ferramenta de linha de comando `security`
- **Integração Plugável**: Funciona com o resolvedor de credenciais do `@omp-provider-capabilities/core`

## Instalação

Instalar via gerenciador de plugins do OMP:

```sh
omp plugin install @omp-provider-capabilities/keychain
```

Instalar do GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/keychain
```

Linkar um checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/keychain
```

Carregar a fonte da extensão para uma invocação:

```sh
omp -e /path/to/omp-provider-capabilities/packages/keychain/src/index.ts
```

## Licença

MIT

