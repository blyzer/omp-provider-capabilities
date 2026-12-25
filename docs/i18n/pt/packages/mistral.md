# @omp-provider-capabilities/mistral

API de batch e ferramentas alojadas da Mistral. Para usar o agente de programação Vibe, instale o [mistral-vibe](mistral-vibe.md).

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `mistral_batch_submit` | Envia um batch (desconto de 50%), com um único modelo por batch |
| `mistral_batch_job` | Lista os trabalhos; para um trabalho concreto, consulta o estado, lê os resultados ou cancela-o |
| `mistral_agent_call` | Chamada à Conversations API com as ferramentas da Mistral |

Em `mistral_agent_call`, o Code Interpreter está ativo por omissão. A geração de imagens, as bibliotecas de documentos (`libraryIds`), os conectores (`connectorIds`) e a pesquisa na Web só são ativados a pedido. Para pesquisar na Web, prefira o `web_search` do OMPv1. As conversas não são guardadas na Mistral.

A biblioteca exporta `MistralAgentSDK`, um ciclo com chamadas a ferramentas sobre Chat Completions.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/mistral
```

Defina `MISTRAL_API_KEY`.

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `batch.enabled` | booleano | `true` |
| `tools.enabled` | booleano | `true` |

`batch.enabled` controla as ferramentas de batch e `tools.enabled` controla as restantes. Para as desativar, use por exemplo `omp plugin config set @omp-provider-capabilities/mistral batch.enabled false` ou o ecrã de definições de plugins e reinicie o OMP. Se instalou com `scripts/install.sh`, defina antes `ompProviderCapabilities: {mistral: {batch.enabled: false}}` em `~/.omp/agent/config.yml`.

## A ter em conta

- Para usar servidores MCP, indique conectores em `connectorIds`; a antiga opção `mcp` já não existe.
- Os trabalhos, com prompts e resultados, ficam em `.batch-store.json`, no diretório de trabalho. Não inclua esse ficheiro no controlo de versões.

[README do pacote (em inglês)](../../../../packages/mistral/README.md) · [Índice](../INDEX.md)
