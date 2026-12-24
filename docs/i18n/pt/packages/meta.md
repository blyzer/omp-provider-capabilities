# @omp-provider-capabilities/meta

Ciclo de agente para usar os modelos Muse da Meta (Spark, Wonder e Ember) no seu próprio código. No OMP, o chat com estes modelos já é nativo.

## O que exporta

`MetaAgentSDK` executa um ciclo com chamadas a ferramentas sobre a API de chat da Meta (modelo por omissão: `muse-spark-1.3`).

A chave é passada ao construtor; o pacote não a lê de nenhuma variável de ambiente. O resultado inclui `result.history`, que pode passar à execução seguinte, mesmo com outro fornecedor.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/meta
```

## A ter em conta

- Não regista ferramentas OMP nem acrescenta modelos ao catálogo.
- O script `scripts/install.sh` e o marketplace não o incluem.
- A definição `agentSdk.enabled` está declarada, mas o código não a consulta.
- Para controlar o Muse Code a partir do OMP, instale o [muse-code-harness](muse-code-harness.md).

[README do pacote (em inglês)](../../../../packages/meta/README.md) · [Índice](../INDEX.md)
