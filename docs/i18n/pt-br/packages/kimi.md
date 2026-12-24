# @omp-provider-capabilities/kimi

Oferece `KimiAgentSDK`, uma classe que executa loops de agente de vários turnos com os modelos Kimi. O chat com Kimi já é nativo do OMPv1 e não precisa deste pacote.

Este pacote não registra ferramentas OMP. Ele serve para quem quer usar a classe no próprio código.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/kimi
```

## Uso no seu código

```typescript
import { KimiAgentSDK } from "@omp-provider-capabilities/kimi";

const agent = new KimiAgentSDK(apiKey);
const result = await agent.run("Explain this error", { model: "kimi-k3.1-pro" });
console.log(result.error ?? result.output);
```

Passe a chave de API no construtor: a classe não lê variáveis de ambiente. Em `run()`, você também pode informar `instruction`, `tools`, `maxTurns` (10 por padrão) e `history`. Para continuar a conversa, passe `result.history` na próxima execução, inclusive com a classe de outro provedor.

## Limites e avisos

- O limite de saída é de 16.000 tokens por resposta, incluindo o raciocínio.
- As chamadas vão para `api.moonshot.cn`; use uma chave válida nesse endpoint.
- A opção `agentSdk.enabled` aparece nas configurações do plugin, mas o código atual não a consulta.

Para controlar o Kimi Code, instale [kimi-code](kimi-code.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/kimi/)
