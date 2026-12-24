# @omp-provider-capabilities/junie

Reúne informações sobre o Junie, agente de programação da JetBrains que funciona com a sua própria chave (BYOK), e sobre a hospedagem dos modelos Mellum.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/junie
```

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `junie_capabilities` | Devolve em JSON as capacidades do Junie: provedores BYOK, Mellum, MCP e ACP |

## Exportações

| Exportação | Uso |
|---|---|
| `getJunieCapabilities()` | Os mesmos dados da ferramenta |
| `MELLUM_MODELS`, `isMellumModel()` | Ids dos modelos Mellum e verificação de um id |
| `getMellumHostingConfig()` | Comandos do Ollama e do vLLM, repositório no Hugging Face, contexto e VRAM necessária |
| `getJunieAuthUrl()` | Endereço de autenticação de cada método |
| `JUNIE_ENV_VARS` | Nomes das variáveis de ambiente da CLI do Junie, como `JUNIE_API_KEY` e `JUNIE_MODEL` |

Os provedores BYOK são Anthropic, OpenAI, Google, xAI, OpenRouter, GitHub Copilot, LiteLLM, Ollama e LM Studio.

## Limites e avisos

- **O Junie não tem API de chat pública.** `JunieAgentSDK` está sempre indisponível e devolve um erro que explica isso. Use a CLI do Junie ou o pacote do provedor cuja chave você usa com ele.
- O pacote apenas informa os nomes das variáveis de ambiente; ele não as lê.
- A opção `agentSdk.enabled` aparece nas configurações do plugin, mas não altera esse comportamento.

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/junie/)
