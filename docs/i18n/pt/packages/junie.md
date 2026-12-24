# @omp-provider-capabilities/junie

Metadados do Junie, o agente da JetBrains, e ajuda para alojar os modelos Mellum. O Junie permite usar as suas próprias chaves (BYOK) da Anthropic, OpenAI, Google, xAI, OpenRouter e GitHub Copilot, ou ligar-se a LiteLLM, Ollama e LM Studio.

## O que exporta

| Nome | Função |
|---|---|
| `junie_capabilities` | Ferramenta OMP que devolve as capacidades do Junie: BYOK, Mellum, MCP e ACP |
| `getJunieCapabilities` | Os mesmos dados, no seu código |
| `MELLUM_MODELS`, `isMellumModel` | Lista e deteção dos modelos Mellum |
| `getMellumHostingConfig` | Configuração sugerida para alojar um Mellum com Ollama, vLLM ou Hugging Face |
| `getJunieAuthUrl`, `JUNIE_ENV_VARS` | Endereços de autenticação e nomes das variáveis da CLI do Junie, como `JUNIE_API_KEY` |
| `JunieAgentSDK` | Classe compatível com a interface `AgentSDK`, mas indisponível |

## Instalação

```sh
omp plugin install @omp-provider-capabilities/junie
```

## A ter em conta

- O Junie não tem uma API pública de chat. `JunieAgentSDK` devolve sempre um erro que o explica e não envia nenhum pedido. Use a CLI do Junie ou o pacote do fornecedor cuja chave utiliza.
- O pacote só indica os nomes das variáveis `JUNIE_*`; não lê os seus valores.
- O script `scripts/install.sh` e o marketplace não o incluem.
- A definição `agentSdk.enabled` está declarada, mas o código não a consulta.

[README do pacote (em inglês)](../../../../packages/junie/README.md) · [Índice](../INDEX.md)
