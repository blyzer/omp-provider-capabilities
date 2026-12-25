# @omp-provider-capabilities/together

API de batch da Together AI, com acesso a um vasto leque de modelos de código aberto.

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `together_batch_submit` | Envia um batch, com um único modelo por batch |
| `together_batch_job` | Lista os trabalhos; para um trabalho concreto, consulta o estado, lê os resultados ou cancela-o |

A biblioteca exporta `TogetherAgentSDK`, um ciclo de agente com chamadas a ferramentas.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/together
```

Defina `TOGETHER_API_KEY`.

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `batch.enabled` | booleano | `true` |

`batch.enabled` controla as ferramentas de batch. Para a desativar, use `omp plugin config set @omp-provider-capabilities/together batch.enabled false` ou o ecrã de definições de plugins e reinicie o OMP. Se instalou com `scripts/install.sh`, defina antes `ompProviderCapabilities: {together: {batch.enabled: false}}` em `~/.omp/agent/config.yml`.

## A ter em conta

- Os modelos de chat não têm desconto em batch. A vantagem está nos limites de utilização, separados dos da API normal.
- Os trabalhos, com prompts e resultados, ficam em `.batch-store.json`, no diretório de trabalho. Não inclua esse ficheiro no controlo de versões.

[README do pacote (em inglês)](../../../../packages/together/README.md) · [Índice](../INDEX.md)
