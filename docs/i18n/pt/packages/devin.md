# @omp-provider-capabilities/devin

Identificador e classe de agente do Devin, com a mesma interface dos outros fornecedores. No OMP, o chat com os modelos SWE do Devin já é nativo.

## O que exporta

- `DEVIN_PROVIDER_ID`: identificador do fornecedor
- `DevinAgentSDK`: classe compatível com a interface `AgentSDK`, mas indisponível

## Instalação

```sh
omp plugin install @omp-provider-capabilities/devin
```

## A ter em conta

- O Devin não tem uma API pública de chat. `DevinAgentSDK` devolve sempre um erro que o explica e não envia nenhum pedido. Use o fornecedor Devin integrado no OMPv1.
- Não regista ferramentas OMP nem acrescenta modelos ao catálogo.
- O script `scripts/install.sh` e o marketplace não o incluem.
- A definição `agentSdk.enabled` está declarada, mas o código não a consulta.

[README do pacote (em inglês)](../../../../packages/devin/README.md) · [Índice](../INDEX.md)
