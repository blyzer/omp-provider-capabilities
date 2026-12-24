# @omp-provider-capabilities/google

Ciclo de agente para usar modelos Gemini no seu próprio código. Para conversar com o Gemini no OMP, use o catálogo nativo do OMPv1.

## O que exporta

`GoogleAgentSDK` executa um ciclo com chamadas a ferramentas (modelo por omissão: `gemini-flash-latest`). Chama sempre a API HTTP do Gemini e não precisa de nenhuma dependência opcional.

A chave usada é a que passar ao construtor; o pacote não a lê de nenhuma variável de ambiente. O resultado inclui `result.history`, que pode passar à execução seguinte, mesmo com outro fornecedor.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/google
```

## A ter em conta

- Não regista ferramentas OMP nem acrescenta modelos ao catálogo.
- O script `scripts/install.sh` e o marketplace não o incluem.
- A definição `agentSdk.enabled` está declarada, mas o código não a consulta.
- Para consultar o Gemini através do ADK como agente externo, instale o [google-adk](google-adk.md).
- O Antigravity é suportado de forma nativa pelo OMPv1.

[README do pacote (em inglês)](../../../../packages/google/README.md) · [Índice](../INDEX.md)
