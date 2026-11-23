# @omp-provider-capabilities/cloudflare

Recursos do provedor Cloudflare Workers AI para OMP: execução assíncrona em lote via API baseada em fila.

## Recursos

- **Batch API Assíncrona**: Execução assíncrona baseada em fila (`queueRequest: true` + poll)
- **Workers AI**: Inferência de modelos serverless na rede de edge da Cloudflare
- **AI Gateway**: 129+ modelos através do Cloudflare AI Gateway

## Instalação

Instalar via gerenciador de plugins do OMP:

```sh
omp plugin install @omp-provider-capabilities/cloudflare
```

Instalar do GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/cloudflare
```

Linkar um checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/cloudflare
```

Carregar a fonte da extensão para uma invocação:

```sh
omp -e /path/to/omp-provider-capabilities/packages/cloudflare/src/index.ts
```

## Licença

MIT

