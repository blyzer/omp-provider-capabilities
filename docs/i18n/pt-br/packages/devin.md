# @omp-provider-capabilities/devin

Exporta `DevinAgentSDK`, a classe do Devin na interface comum de agentes deste repositório, e o identificador `DEVIN_PROVIDER_ID`.

**O Devin não tem API de chat pública.** Por isso a classe está sempre indisponível: `isAvailable()` devolve `false` e `run()` devolve um erro explicando o motivo. O pacote também não registra ferramentas OMP.

## O que usar

Para trabalhar com o Devin e os modelos SWE no OMP, use o provedor Devin nativo do OMPv1.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/devin
```

Não há nada a configurar. A opção `agentSdk.enabled` aparece nas configurações do plugin, mas não altera esse comportamento.

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/devin/)
