# @omp-provider-capabilities/kiro

Exporta `KiroAgentSDK`, a classe do Kiro na interface comum de agentes deste repositório, e o identificador `KIRO_PROVIDER_ID`.

**O Kiro não tem API de chat pública.** Por isso a classe está sempre indisponível: `isAvailable()` devolve `false` e `run()` devolve um erro explicando o motivo. O pacote também não registra ferramentas OMP.

## O que usar

- Para controlar o Kiro como agente externo, instale [kiro-harness](kiro-harness.md), que executa a CLI do Kiro.
- Para conversar com os modelos do Kiro no OMP, use o provedor nativo do OMPv1.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/kiro
```

Não há nada a configurar. A opção `agentSdk.enabled` aparece nas configurações do plugin, mas não altera esse comportamento.

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/kiro/)
