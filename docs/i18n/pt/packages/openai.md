# @omp-provider-capabilities/openai

Recursos do provedor OpenAI para OMP: execução em lote, ferramentas do lado do servidor e wrapper do Agent SDK.

## Recursos

- **Batch API**: `/v1/batches` com 50% de desconto de custo
- **Ferramentas do Lado do Servidor**: Code Interpreter, Web Search, File Search
- **Agent SDK**: Wrapper de `@openai/agents` com fallback HTTP direto

## Instalação

Instalar via gerenciador de plugins do OMP:

```sh
omp plugin install @omp-provider-capabilities/openai
```

Instalar do GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/openai
```

Linkar um checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/openai
```

Carregar a fonte da extensão para uma invocação:

```sh
omp -e /path/to/omp-provider-capabilities/packages/openai/src/index.ts
```

## Licença

MIT

