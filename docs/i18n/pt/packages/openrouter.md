# @omp-provider-capabilities/openrouter

API de batch e ferramentas de servidor da OpenRouter, com acesso a mais de 640 modelos.

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `openrouter_batch_submit` | Envia um batch (normalmente com 50% de desconto), com um único modelo por batch |
| `openrouter_batch_job` | Lista os trabalhos; para um trabalho concreto, consulta o estado, lê os resultados ou cancela-o |
| `openrouter_server_side_call` | Chamada à Responses API com as ferramentas de servidor da OpenRouter (beta) |

Em `openrouter_server_side_call`, todas as ferramentas estão desligadas por omissão: Advisor (`advisorModel`), Subagent (`subagentModel`), Fusion, Web Fetch, geração de imagens, shell e pesquisa na Web. Para as duas últimas, prefira as ferramentas nativas do OMPv1.

A biblioteca exporta `OpenRouterAgentSDK`, um ciclo de agente com chamadas a ferramentas.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/openrouter
```

Defina `OPENROUTER_API_KEY`.

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `batch.enabled` | booleano | `true` |
| `tools.enabled` | booleano | `true` |

`batch.enabled` controla as ferramentas de batch e `tools.enabled` controla as restantes. Para as desativar, use por exemplo `omp plugin config set @omp-provider-capabilities/openrouter batch.enabled false` ou o ecrã de definições de plugins e reinicie o OMP. Se instalou com `scripts/install.sh`, defina antes `ompProviderCapabilities: {openrouter: {batch.enabled: false}}` em `~/.omp/agent/config.yml`.

## A ter em conta

- O modelo tem de ter uma variante para batch.
- A OpenRouter ativa o cancelamento organização a organização. Ao cancelar um batch que não tenha sido executado pela OpenAI, perde os resultados já concluídos, que são cobrados na mesma.
- A Fusion consulta um painel de modelos, e todos eles são cobrados.
- Os trabalhos, com prompts e resultados, ficam em `.batch-store.json`, no diretório de trabalho. Não inclua esse ficheiro no controlo de versões.

[README do pacote (em inglês)](../../../../packages/openrouter/README.md) · [Índice](../INDEX.md)
