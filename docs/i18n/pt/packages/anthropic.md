# @omp-provider-capabilities/anthropic

Recursos do provedor Anthropic para OMP: execução em lote, ferramentas HTTP diretas e wrapper do Agent SDK.

## Recursos

- **Batch API**: `/v1/message_batches` com 50% de desconto de custo
- **Ferramentas HTTP Diretas**: Advisor Tool, Tool Search, Programmatic Tools
- **Agent SDK**: Wrapper de `@anthropic-ai/claude-agent-sdk` com fallback HTTP direto

## Instalação

Instalar via gerenciador de plugins do OMP:

```sh
omp plugin install @omp-provider-capabilities/anthropic
```

Instalar do GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/anthropic
```

Linkar um checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/anthropic
```

Carregar a fonte da extensão para uma invocação:

```sh
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

## Licença

MIT

