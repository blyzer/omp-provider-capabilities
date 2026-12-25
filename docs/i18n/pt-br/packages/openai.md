# @omp-provider-capabilities/openai

Acrescenta ao OMPv1 a API de batch da OpenAI e as ferramentas hospedadas da Responses API.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/openai
```

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `openai_batch_submit` | Envia um batch com 50% de desconto. Um único modelo por batch |
| `openai_batch_job` | Lista os jobs, consulta um deles, lê os resultados ou cancela (`list`, `status`, `results`, `cancel`) |
| `openai_server_side_call` | Faz uma chamada à Responses API com ferramentas hospedadas e devolve a resposta bruta |

O Code Interpreter vem ligado em `openai_server_side_call`. File Search (`fileSearch`, com `vectorStoreIds`), geração de imagens (`imageGeneration`), MCP remoto (`mcpServers`), Shell (`shell`) e Web Search (`webSearch`) são opcionais. Para terminal e busca na web no dia a dia, prefira o bash e o web_search do OMPv1.

## Configuração

Defina `OPENAI_API_KEY` no ambiente antes de iniciar o OMP. O login feito no OMP não basta para estas ferramentas.

`batch.enabled` controla as ferramentas de batch e `tools.enabled` controla as demais. Para desativá-las, use por exemplo `omp plugin config set @omp-provider-capabilities/openai batch.enabled false` ou a tela de configurações de plugins e reinicie o OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {openai: {batch.enabled: false}}` em `~/.omp/agent/config.yml`.

## Limites e avisos

- As ferramentas de servidores MCP remotos rodam **sem aprovação**. Informe apenas servidores confiáveis e, se possível, limite-os com `allowedTools`.
- Os jobs, com prompts e resultados, ficam em `.batch-store.json` no diretório de trabalho. Não versione esse arquivo.
- Um batch pode levar até 24 horas. Consulte o andamento de tempos em tempos, sem repetir a chamada em sequência.

## Uso no seu código

`OpenAIAgentSDK`, em `@omp-provider-capabilities/openai`, executa um loop com chamadas de ferramentas pela Responses API (modelo padrão: `gpt-6.1-sol`). Sempre chama a API HTTP da OpenAI com a chave passada ao construtor e não precisa de nenhuma dependência opcional.

Para controlar o Codex como agente externo, instale [codex](codex.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/openai/)
