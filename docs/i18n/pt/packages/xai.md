# @omp-provider-capabilities/xai

API de batch e ferramentas agênticas da xAI, mais um ciclo de agente para o seu próprio código.

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `xai_batch_submit` | Envia um batch (desconto de 20% nos modelos abrangidos) |
| `xai_batch_job` | Lista os trabalhos; para um trabalho concreto, consulta o estado, lê os resultados ou cancela-o |
| `xai_agentic_call` | Chamada à Responses API com as ferramentas integradas da xAI |

Em `xai_agentic_call`, a execução de código está ativa por omissão. O X Search, o Collections Search (exige `collectionIds`), a geração de imagens, os servidores MCP remotos e a pesquisa na Web só são ativados a pedido. Para pesquisar na Web, prefira o `web_search` do OMPv1.

A biblioteca exporta `xAIAgentSDK`, um ciclo com chamadas a ferramentas sobre a Responses API (modelo por omissão: `grok-4.6`).

## Instalação

```sh
omp plugin install @omp-provider-capabilities/xai
```

Defina `XAI_API_KEY`.

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `batch.enabled` | booleano | `true` |
| `tools.enabled` | booleano | `true` |

`batch.enabled` controla as ferramentas de batch e `tools.enabled` controla as restantes. Para as desativar, use por exemplo `omp plugin config set @omp-provider-capabilities/xai batch.enabled false` ou o ecrã de definições de plugins e reinicie o OMP. Se instalou com `scripts/install.sh`, defina antes `ompProviderCapabilities: {xai: {batch.enabled: false}}` em `~/.omp/agent/config.yml`.

## A ter em conta

- As ferramentas dos servidores MCP remotos são executadas **sem pedir aprovação**. Indique apenas servidores em que confia e, se possível, restrinja-os com `allowedTools`.
- Os trabalhos, com prompts e resultados, ficam em `.batch-store.json`, no diretório de trabalho. Não inclua esse ficheiro no controlo de versões.
- Para usar o Grok Build como agente externo, instale o [grok-build](grok-build.md).

[README do pacote (em inglês)](../../../../packages/xai/README.md) · [Índice](../INDEX.md)
