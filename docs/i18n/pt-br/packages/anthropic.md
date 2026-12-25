# @omp-provider-capabilities/anthropic

Acrescenta ao OMPv1 a API de batch da Anthropic e três ferramentas que rodam nos servidores dela. As chamadas são feitas por HTTP direto. O chat com Claude, o cache de prompt e o Watchdog Advisor continuam sendo os nativos do OMPv1.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/anthropic
```

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `anthropic_batch_submit` | Envia um batch à Message Batches API, com 50% de desconto. Aceita modelos diferentes no mesmo batch |
| `anthropic_batch_job` | Lista os jobs, consulta um deles, lê os resultados ou cancela (`list`, `status`, `results`, `cancel`) |
| `anthropic_advisor_call` | Usa a Advisor Tool (`advisor_20260301`): o modelo executor consulta um modelo mais forte durante a resposta. Não é o Watchdog Advisor |
| `anthropic_tool_search_call` | Usa o Tool Search: Claude pesquisa entre as suas `tools` e carrega só as necessárias |
| `anthropic_programmatic_call` | Usa o Programmatic Tool Calling: Claude chama as suas `tools` a partir de código executado em um contêiner hospedado |

As três últimas devolvem a resposta bruta da API. A extensão não executa as suas ferramentas: você as executa e devolve os resultados na chamada seguinte. No Programmatic Tool Calling, envie também o `container` da resposta anterior.

## Configuração

Defina `ANTHROPIC_API_KEY` no ambiente antes de iniciar o OMP. O login feito no OMP não basta para estas ferramentas.

- O modelo consultor padrão é `claude-opus-5-6`, ou `claude-fable-5-2` quando o executor é Fable/Mythos 5.1 ou posterior.
- `maxTokens` vale 16000 por padrão e inclui o raciocínio. `effort` é opcional.

`batch.enabled` controla as ferramentas de batch e `tools.enabled` controla as demais. Para desativá-las, use por exemplo `omp plugin config set @omp-provider-capabilities/anthropic batch.enabled false` ou a tela de configurações de plugins e reinicie o OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {anthropic: {batch.enabled: false}}` em `~/.omp/agent/config.yml`.

## Limites e avisos

- Opus 5.6 e Fable exigem retenção de dados por 30 dias. Se a sua organização usa retenção zero, passe `advisorModel: "claude-opus-5-5"`.
- O Programmatic Tool Calling não está disponível no Haiku 4.5.
- Os jobs, com prompts e resultados, ficam em `.batch-store.json` no diretório de trabalho. Não versione esse arquivo.
- Um batch pode levar até 24 horas. Consulte o andamento de tempos em tempos, sem repetir a chamada em sequência.

## Uso no seu código

`AnthropicAgentSDK`, em `@omp-provider-capabilities/anthropic`, executa um loop de agente. Com ferramentas próprias ou histórico, usa sempre a Messages API. Nos demais casos, se `@anthropic-ai/claude-agent-sdk` (opcional) estiver instalado, a execução passa para esse SDK, que traz ferramentas locais próprias, como `Read` e `Bash`.

Para controlar sessões do Claude Code, instale [claude-code](claude-code.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/anthropic/)
