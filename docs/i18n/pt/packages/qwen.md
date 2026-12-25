# @omp-provider-capabilities/qwen

API de batch do Qwen (Alibaba) através do Dashscope, por uma interface compatível com a OpenAI. Suporta contextos até 256K.

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `qwen_batch_submit` | Envia um batch (desconto de 50%), com um único modelo por batch |
| `qwen_batch_job` | Lista os trabalhos; para um trabalho concreto, consulta o estado, lê os resultados ou cancela-o |

A biblioteca exporta `QwenAgentSDK`, um ciclo de agente com chamadas a ferramentas.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/qwen
```

## Variáveis de ambiente

| Variável | Utilização |
|---|---|
| `DASHSCOPE_API_KEY` | Chave da API; obrigatória |
| `DASHSCOPE_BATCH_BASE_URL` | Endpoint de batch; por omissão, o de Pequim |

As chaves são regionais. Com uma chave de Singapura, defina:

```sh
export DASHSCOPE_BATCH_BASE_URL=https://dashscope-intl.aliyuncs.com/compatible-mode
```

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `batch.enabled` | booleano | `true` |

`batch.enabled` controla as ferramentas de batch. Para a desativar, use `omp plugin config set @omp-provider-capabilities/qwen batch.enabled false` ou o ecrã de definições de plugins e reinicie o OMP. Se instalou com `scripts/install.sh`, defina antes `ompProviderCapabilities: {qwen: {batch.enabled: false}}` em `~/.omp/agent/config.yml`.

## A ter em conta

Os trabalhos, com prompts e resultados, ficam em `.batch-store.json`, no diretório de trabalho. Não inclua esse ficheiro no controlo de versões.

[README do pacote (em inglês)](../../../../packages/qwen/README.md) · [Índice](../INDEX.md)
