# @omp-provider-capabilities/openrouter

Recursos do provedor OpenRouter para OMP: execução em lote e ferramentas do servidor.

## Recursos

- **Batch API**: `/v1/batches` com 50% de desconto de custo (compatível com OpenAI, multi-endpoint)
- **Ferramentas do Servidor**: Shell, Web Search (beta)
- **640+ Modelos**: Acesso a uma ampla gama de modelos através do OpenRouter

## Instalação

Instalar via gerenciador de plugins do OMP:

```sh
omp plugin install @omp-provider-capabilities/openrouter
```

Instalar do GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/openrouter
```

Linkar um checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/openrouter
```

Carregar a fonte da extensão para uma invocação:

```sh
omp -e /path/to/omp-provider-capabilities/packages/openrouter/src/index.ts
```

## Licença

MIT

