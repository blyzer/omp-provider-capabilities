# @omp-provider-capabilities/meta

Oferece `MetaAgentSDK`, uma classe que executa loops de agente de vários turnos com os modelos Muse, da Meta (Spark, Wonder e Ember). O OMPv1 já traz esses modelos no catálogo nativo.

Este pacote não registra ferramentas OMP. Ele serve para quem quer usar a classe no próprio código.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/meta
```

## Uso no seu código

```typescript
import { MetaAgentSDK } from "@omp-provider-capabilities/meta";

const agent = new MetaAgentSDK(apiKey);
const result = await agent.run("Explain this error", { model: "muse-spark-1.3" });
console.log(result.error ?? result.output);
```

Passe a chave de API no construtor: a classe não lê variáveis de ambiente. Em `run()`, você também pode informar `instruction`, `tools`, `maxTurns` (10 por padrão) e `history`. Para continuar a conversa, passe `result.history` na próxima execução, inclusive com a classe de outro provedor.

## Limites e avisos

- O limite de saída é de 16.000 tokens por resposta, incluindo o raciocínio.
- A opção `agentSdk.enabled` aparece nas configurações do plugin, mas o código atual não a consulta.

Para controlar o Muse Code, instale [muse-code-harness](muse-code-harness.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/meta/)
