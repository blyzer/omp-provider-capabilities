# @omp-provider-capabilities/kilo

Ciclo de agente para usar no seu próprio código o gateway da Kilo, com mais de 500 modelos de mais de 60 fornecedores. No OMP, a Kilo já faz parte do catálogo nativo.

## O que exporta

`KiloAgentSDK` executa um ciclo com chamadas a ferramentas através do gateway (modelo por omissão: `kilo-auto/efficient`).

A chave é passada ao construtor; o pacote não a lê de nenhuma variável de ambiente. O resultado inclui `result.history`, que pode passar à execução seguinte, mesmo com outro fornecedor.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/kilo
```

## A ter em conta

- Não regista ferramentas OMP nem acrescenta modelos ao catálogo.
- O script `scripts/install.sh` e o marketplace não o incluem.
- A definição `agentSdk.enabled` está declarada, mas o código não a consulta.
- Para controlar o Kilo Code a partir do OMP, instale o [kilo-code](kilo-code.md).
- Para os modelos gratuitos da Kilo sem conta, veja [anonymous-providers](anonymous-providers.md).

[README do pacote (em inglês)](../../../../packages/kilo/README.md) · [Índice](../INDEX.md)
