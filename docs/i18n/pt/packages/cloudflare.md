# @omp-provider-capabilities/cloudflare

Execução assíncrona em batch no Cloudflare Workers AI, através de filas.

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `cloudflare_batch_submit` | Coloca um batch na fila, com um único modelo por batch |
| `cloudflare_batch_job` | Lista os trabalhos, consulta um deles ou lê os resultados |

A biblioteca exporta `CloudflareAgentSDK`, um ciclo de agente com chamadas a ferramentas.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/cloudflare
```

## Variáveis de ambiente

São precisas ambas:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `batch.enabled` | booleano | `true` |

`batch.enabled` controla as ferramentas de batch. Para a desativar, use `omp plugin config set @omp-provider-capabilities/cloudflare batch.enabled false` ou o ecrã de definições de plugins e reinicie o OMP. Se instalou com `scripts/install.sh`, defina antes `ompProviderCapabilities: {cloudflare: {batch.enabled: false}}` em `~/.omp/agent/config.yml`.

## A ter em conta

- A Cloudflare não permite cancelar um batch que já esteja na fila.
- A entrada segue o esquema de batch de cada modelo: o `gpt-oss` não aceita `maxTokens` e, no Llama 3.3, as mensagens são reunidas num único prompt.
- Os trabalhos, com prompts e resultados, ficam em `.batch-store.json`, no diretório de trabalho. Não inclua esse ficheiro no controlo de versões.

[README do pacote (em inglês)](../../../../packages/cloudflare/README.md) · [Índice](../INDEX.md)
