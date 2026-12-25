# @omp-provider-capabilities/openrouter

Acrescenta ao OMPv1 a API de batch do OpenRouter e as ferramentas de servidor dele, que estão em beta. O OpenRouter dá acesso a mais de 640 modelos.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/openrouter
```

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `openrouter_batch_submit` | Envia um batch, normalmente com 50% de desconto. Um único modelo por batch |
| `openrouter_batch_job` | Lista os jobs, consulta um deles, lê os resultados ou cancela (`list`, `status`, `results`, `cancel`) |
| `openrouter_server_side_call` | Faz uma chamada à Responses API com ferramentas de servidor e devolve a resposta bruta |

Em `openrouter_server_side_call`, todas as ferramentas vêm desligadas. Ative as que quiser:

- `advisorModel`: modelo mais forte a ser consultado (Advisor)
- `subagentModel`: modelo que recebe tarefas delegadas (Subagent)
- `fusion`: painel de modelos com um analista
- `webFetch` e `imageGeneration`
- `shell` e `webSearch`: no dia a dia, prefira o bash e o web_search do OMPv1

## Configuração

Defina `OPENROUTER_API_KEY` no ambiente antes de iniciar o OMP. O login feito no OMP não basta para estas ferramentas.

`batch.enabled` controla as ferramentas de batch e `tools.enabled` controla as demais. Para desativá-las, use por exemplo `omp plugin config set @omp-provider-capabilities/openrouter batch.enabled false` ou a tela de configurações de plugins e reinicie o OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {openrouter: {batch.enabled: false}}` em `~/.omp/agent/config.yml`.

## Limites e avisos

- O modelo precisa ter uma variante para batch.
- O OpenRouter libera o cancelamento por organização. Ao cancelar um batch que não foi executado pela OpenAI, você perde os resultados já prontos, e eles são cobrados mesmo assim.
- `fusion` cobra por todos os modelos do painel.
- Os jobs, com prompts e resultados, ficam em `.batch-store.json` no diretório de trabalho. Não versione esse arquivo.
- Um batch pode levar até 24 horas. Consulte o andamento de tempos em tempos, sem repetir a chamada em sequência.

## Uso no seu código

O pacote exporta `OpenRouterAgentSDK`, que executa um loop de agente com chamadas de ferramentas.

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/openrouter/)
