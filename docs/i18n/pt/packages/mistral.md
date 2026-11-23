# @omp-provider-capabilities/mistral

Recursos do provedor Mistral para OMP: execução em lote, Agents API e wrapper do Agent SDK.

## Recursos

- **Batch API**: `/v1/batches` com 50% de desconto de custo (compatível com OpenAI)
- **Agents API**: Code Execution, Web Search, Image Generation, integração MCP
- **Agent SDK**: Wrapper de `@mistralai/mistralai` com fallback HTTP direto

## Instalação

Instalar via gerenciador de plugins do OMP:

```sh
omp plugin install @omp-provider-capabilities/mistral
```

Instalar do GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/mistral
```

Linkar um checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/mistral
```

Carregar a fonte da extensão para uma invocação:

```sh
omp -e /path/to/omp-provider-capabilities/packages/mistral/src/index.ts
```

## Licença

MIT

