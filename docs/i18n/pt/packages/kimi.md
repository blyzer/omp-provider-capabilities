# @omp-provider-capabilities/kimi

Ciclo de agente para usar modelos Kimi no seu próprio código. No OMP, o chat com estes modelos já é nativo.

## O que exporta

`KimiAgentSDK` executa um ciclo com chamadas a ferramentas sobre a API de chat da Moonshot (modelo por omissão: `kimi-k3.1-pro`).

A chave é passada ao construtor; o pacote não a lê de nenhuma variável de ambiente. O resultado inclui `result.history`, que pode passar à execução seguinte, mesmo com outro fornecedor.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/kimi
```

## A ter em conta

- Não regista ferramentas OMP nem acrescenta modelos ao catálogo.
- O script `scripts/install.sh` e o marketplace não o incluem.
- A definição `agentSdk.enabled` está declarada, mas o código não a consulta.
- Usa o endpoint `api.moonshot.cn`; a chave tem de ser válida aí.
- Para controlar o Kimi Code a partir do OMP, instale o [kimi-code](kimi-code.md).

[README do pacote (em inglês)](../../../../packages/kimi/README.md) · [Índice](../INDEX.md)
