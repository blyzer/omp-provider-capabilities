# @omp-provider-capabilities/google

Oferece `GoogleAgentSDK`, uma classe que executa loops de agente de vários turnos com os modelos Gemini. O chat com Gemini já é nativo do OMPv1 e não precisa deste pacote.

Este pacote não registra ferramentas OMP. Ele serve para quem quer usar a classe no próprio código.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/google
```

## Uso no seu código

```typescript
import { GoogleAgentSDK } from "@omp-provider-capabilities/google";

const agent = new GoogleAgentSDK(apiKey);
const result = await agent.run("Explain this error", { model: "gemini-flash-latest" });
console.log(result.error ?? result.output);
```

Passe a chave de API no construtor: a classe não lê variáveis de ambiente. Em `run()`, você também pode informar `instruction`, `tools`, `maxTurns` (10 por padrão) e `history`. Para continuar a conversa, passe `result.history` na próxima execução, inclusive com a classe de outro provedor.

## Limites e avisos

- A classe sempre chama a API do Gemini por HTTP, com a chave passada ao construtor. Não precisa de nenhuma dependência opcional.
- O pacote não faz parte do marketplace nem é incluído por `scripts/install.sh`.
- A opção `agentSdk.enabled` aparece nas configurações do plugin, mas o código atual não a consulta.

## O que usar em cada caso

| Necessidade | Use |
|---|---|
| Gemini como provedor de chat no OMP | Catálogo nativo do OMPv1 |
| Google ADK como harness externo | [google-adk](google-adk.md) |
| CLI do Google Antigravity | Suporte nativo do OMPv1 |

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/google/)
