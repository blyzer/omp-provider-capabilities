# @omp-provider-capabilities/qwen

Recursos do provedor Qwen (Alibaba/Dashscope) para OMP: execução em lote via API compatível com OpenAI.

## Recursos

- **Batch API**: `/v1/batches` com 50% de desconto de custo (compatível com OpenAI)
- **Contexto 256K**: Janela de contexto estendida para jobs em lote
- **Integração Dashscope**: Suporte nativo para a plataforma Dashscope da Alibaba Cloud

## Instalação

Instalar via gerenciador de plugins do OMP:

```sh
omp plugin install @omp-provider-capabilities/qwen
```

Instalar do GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/qwen
```

Linkar um checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/qwen
```

Carregar a fonte da extensão para uma invocação:

```sh
omp -e /path/to/omp-provider-capabilities/packages/qwen/src/index.ts
```

## Licença

MIT

