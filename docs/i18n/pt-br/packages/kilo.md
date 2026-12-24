# @omp-provider-capabilities/kilo

Oferece `KiloAgentSDK`, uma classe que executa loops de agente de vários turnos pelo gateway da Kilo, com mais de 500 modelos de mais de 60 provedores. O OMPv1 já traz a Kilo no catálogo nativo.

Este pacote não registra ferramentas OMP. Ele serve para quem quer usar a classe no próprio código.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/kilo
```

## Uso no seu código

```typescript
import { KiloAgentSDK } from "@omp-provider-capabilities/kilo";

const agent = new KiloAgentSDK(apiKey);
const result = await agent.run("Explain this error", { model: "kilo-auto/efficient" });
console.log(result.error ?? result.output);
```

Passe a chave de API no construtor: a classe não lê variáveis de ambiente. Em `run()`, você também pode informar `instruction`, `tools`, `maxTurns` (10 por padrão) e `history`. Para continuar a conversa, passe `result.history` na próxima execução, inclusive com a classe de outro provedor.

## Limites e avisos

- A classe exige uma chave da Kilo. Para usar os modelos gratuitos sem conta, veja [anonymous-providers](anonymous-providers.md).
- A opção `agentSdk.enabled` aparece nas configurações do plugin, mas o código atual não a consulta.

Para controlar o Kilo Code, instale [kilo-code](kilo-code.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/kilo/)
