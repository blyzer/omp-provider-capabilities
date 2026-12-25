# @omp-provider-capabilities/anthropic

API de batch e ferramentas de servidor da Anthropic, por HTTP direto. O Watchdog Advisor, o streaming do catálogo e a cache de prompts do chat continuam a ser os do OMPv1.

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `anthropic_batch_submit` | Envia um batch pela Message Batches API |
| `anthropic_batch_job` | Lista os trabalhos; para um trabalho concreto, consulta o estado, lê os resultados ou cancela-o |
| `anthropic_advisor_call` | Chamada com o Advisor Tool (`advisor_20260301`), que **não** é o Watchdog Advisor |
| `anthropic_tool_search_call` | Tool Search: indique as suas `tools`, que seguem com carregamento diferido |
| `anthropic_programmatic_call` | Programmatic Tool Calling: o Claude chama as suas `tools` a partir da execução de código |

As três ferramentas `*_call` devolvem a resposta em bruto. A extensão não executa as suas `tools`.

A biblioteca exporta ainda `AnthropicAgentSDK`, um ciclo de agente sobre a Messages API. Com ferramentas próprias ou histórico, usa sempre essa API. Nos restantes casos, se o `@anthropic-ai/claude-agent-sdk` (opcional) estiver instalado, a execução passa para esse SDK, que traz as suas próprias ferramentas locais, como `Read` e `Bash`.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/anthropic
```

Defina `ANTHROPIC_API_KEY`.

## Valores por omissão

- Modelo do advisor: `claude-opus-5-6`, ou `claude-fable-5-2` quando o executor é um Fable ou Mythos a partir da 5.1.
- Modelo do agente: `claude-opus-5-6`. `maxTokens`: 16000.
- `effort` é opcional e corresponde a `output_config.effort`.

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `batch.enabled` | booleano | `true` |
| `tools.enabled` | booleano | `true` |

`batch.enabled` controla as ferramentas de batch e `tools.enabled` controla as restantes. Para as desativar, use por exemplo `omp plugin config set @omp-provider-capabilities/anthropic batch.enabled false` ou o ecrã de definições de plugins e reinicie o OMP. Se instalou com `scripts/install.sh`, defina antes `ompProviderCapabilities: {anthropic: {batch.enabled: false}}` em `~/.omp/agent/config.yml`.

## A ter em conta

- O Opus 5.6 e o Fable exigem retenção de dados durante 30 dias. Se a sua organização tiver retenção zero, passe `advisorModel: "claude-opus-5-5"`.
- Os trabalhos, com prompts e resultados, ficam em `.batch-store.json`, no diretório de trabalho. Não inclua esse ficheiro no controlo de versões.
- Para sessões do Claude Code, use o pacote [claude-code](claude-code.md).

[README do pacote (em inglês)](../../../../packages/anthropic/README.md) · [Índice](../INDEX.md)
