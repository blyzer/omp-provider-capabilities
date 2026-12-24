# @omp-provider-capabilities/kiro

Identificador e classe de agente do Kiro, com a mesma interface dos outros fornecedores. No OMP, o chat com o Kiro já é nativo.

## O que exporta

- `KIRO_PROVIDER_ID`: identificador do fornecedor
- `KiroAgentSDK`: classe compatível com a interface `AgentSDK`, mas indisponível

## Instalação

```sh
omp plugin install @omp-provider-capabilities/kiro
```

## A ter em conta

- O Kiro não tem uma API pública de chat. `KiroAgentSDK` devolve sempre um erro que o explica e não envia nenhum pedido.
- Para controlar o Kiro a partir do OMP, instale o [kiro-harness](kiro-harness.md), que usa a CLI.
- Não regista ferramentas OMP nem acrescenta modelos ao catálogo.
- O script `scripts/install.sh` e o marketplace não o incluem.
- A definição `agentSdk.enabled` está declarada, mas o código não a consulta.

[README do pacote (em inglês)](../../../../packages/kiro/README.md) · [Índice](../INDEX.md)
