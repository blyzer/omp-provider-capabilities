# @omp-provider-capabilities/mistral

Acrescenta ao OMPv1 a API de batch da Mistral e as ferramentas integradas da Conversations API.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/mistral
```

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `mistral_batch_submit` | Envia um batch com 50% de desconto. Um único modelo por batch |
| `mistral_batch_job` | Lista os jobs, consulta um deles, lê os resultados ou cancela (`list`, `status`, `results`, `cancel`) |
| `mistral_agent_call` | Faz uma chamada à Conversations API com ferramentas integradas e devolve a resposta bruta |

O Code Interpreter (`codeExecution`) vem ligado em `mistral_agent_call`. São opcionais a geração de imagens (`imageGen`), as bibliotecas de documentos (`libraryIds`), os conectores do Mistral Studio (`connectorIds`) e a busca na web (`webSearch`; prefira o web_search do OMPv1). As conversas não são armazenadas na Mistral.

## Configuração

Defina `MISTRAL_API_KEY` no ambiente antes de iniciar o OMP. O login feito no OMP não basta para estas ferramentas.

`batch.enabled` controla as ferramentas de batch e `tools.enabled` controla as demais. Para desativá-las, use por exemplo `omp plugin config set @omp-provider-capabilities/mistral batch.enabled false` ou a tela de configurações de plugins e reinicie o OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {mistral: {batch.enabled: false}}` em `~/.omp/agent/config.yml`.

## Limites e avisos

- Para usar servidores MCP, cadastre-os como conectores e passe `connectorIds`. A antiga opção `mcp` não existe mais.
- Os jobs, com prompts e resultados, ficam em `.batch-store.json` no diretório de trabalho. Não versione esse arquivo.
- Um batch pode levar até 24 horas. Consulte o andamento de tempos em tempos, sem repetir a chamada em sequência.

## Uso no seu código

`MistralAgentSDK`, em `@omp-provider-capabilities/mistral`, executa um loop com chamadas de ferramentas pela API Chat Completions (modelo padrão: `mistral-large-latest`).

Para o agente de programação Vibe, instale [mistral-vibe](mistral-vibe.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/mistral/)
