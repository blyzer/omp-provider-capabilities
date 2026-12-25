# @omp-provider-capabilities/openai

API de batch e ferramentas alojadas da OpenAI, mais um ciclo de agente para o seu próprio código.

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `openai_batch_submit` | Envia um batch (desconto de 50%), com um único modelo por batch |
| `openai_batch_job` | Lista os trabalhos; para um trabalho concreto, consulta o estado, lê os resultados ou cancela-o |
| `openai_server_side_call` | Chamada à Responses API com ferramentas alojadas |

Em `openai_server_side_call`, o Code Interpreter está ativo por omissão. O File Search (exige `vectorStoreIds`), a geração de imagens, os servidores MCP remotos, a shell e a pesquisa na Web só são ativados a pedido. Para shell e pesquisa, prefira as ferramentas nativas do OMPv1.

A biblioteca exporta `OpenAIAgentSDK`, um ciclo com chamadas a ferramentas sobre a Responses API (modelo por omissão: `gpt-6.1-sol`). Chama sempre a API HTTP da OpenAI com a chave passada ao construtor e não precisa de nenhuma dependência opcional.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/openai
```

Defina `OPENAI_API_KEY`.

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `batch.enabled` | booleano | `true` |
| `tools.enabled` | booleano | `true` |

`batch.enabled` controla as ferramentas de batch e `tools.enabled` controla as restantes. Para as desativar, use por exemplo `omp plugin config set @omp-provider-capabilities/openai batch.enabled false` ou o ecrã de definições de plugins e reinicie o OMP. Se instalou com `scripts/install.sh`, defina antes `ompProviderCapabilities: {openai: {batch.enabled: false}}` em `~/.omp/agent/config.yml`.

## A ter em conta

- As ferramentas dos servidores MCP remotos são executadas **sem pedir aprovação**. Indique apenas servidores em que confia e, se possível, restrinja-os com `allowedTools`.
- Os trabalhos, com prompts e resultados, ficam em `.batch-store.json`, no diretório de trabalho. Não inclua esse ficheiro no controlo de versões.

[README do pacote (em inglês)](../../../../packages/openai/README.md) · [Índice](../INDEX.md)
