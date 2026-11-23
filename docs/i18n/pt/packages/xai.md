# @omp-provider-capabilities/xai

Recursos do provedor xAI para OMP: execução em lote, ferramentas agênticas e wrapper do Agent SDK.

## Recursos

- **Batch API**: `/v1/batches` com 20% de desconto de custo (compatível com OpenAI)
- **Ferramentas Agênticas**: Web Search, X Search, Code Execution, Collections Search
- **Agent SDK**: Wrapper de `@xai-official/sdk` com fallback HTTP direto

## Instalação

Instalar via gerenciador de plugins do OMP:

```sh
omp plugin install @omp-provider-capabilities/xai
```

Instalar do GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/xai
```

Linkar um checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/xai
```

Carregar a fonte da extensão para uma invocação:

```sh
omp -e /path/to/omp-provider-capabilities/packages/xai/src/index.ts
```

## Licença

MIT

