# @omp-provider-capabilities/deepseek

Ciclo de agente para usar modelos DeepSeek no seu próprio código. No OMP, o chat com estes modelos já é nativo.

## O que exporta

`DeepSeekAgentSDK` executa um ciclo com chamadas a ferramentas sobre a API de chat da DeepSeek (modelo por omissão: `deepseek-v4-pro`).

A chave é passada ao construtor; o pacote não a lê de nenhuma variável de ambiente. O resultado inclui `result.history`, que pode passar à execução seguinte, mesmo com outro fornecedor.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/deepseek
```

## A ter em conta

- Não regista ferramentas OMP nem acrescenta modelos ao catálogo.
- O script `scripts/install.sh` e o marketplace não o incluem.
- A definição `agentSdk.enabled` está declarada, mas o código não a consulta.
- Para controlar o DeepSeek Harness a partir do OMP, instale o [dsh](dsh.md).

[README do pacote (em inglês)](../../../../packages/deepseek/README.md) · [Índice](../INDEX.md)
