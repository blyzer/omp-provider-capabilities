# @omp-provider-capabilities/together

Recursos do provedor Together AI para OMP: execução em lote via API compatível com OpenAI.

## Recursos

- **Batch API**: `/v1/batches` com 50% de desconto de custo (compatível com OpenAI)
- **Agregação de Modelos**: Acesso a uma ampla gama de modelos de código aberto

## Instalação

Instalar via gerenciador de plugins do OMP:

```sh
omp plugin install @omp-provider-capabilities/together
```

Instalar do GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/together
```

Linkar um checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/together
```

Carregar a fonte da extensão para uma invocação:

```sh
omp -e /path/to/omp-provider-capabilities/packages/together/src/index.ts
```

## Licença

MIT

