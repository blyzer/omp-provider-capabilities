# @omp-provider-capabilities/deepseek

Oferece `DeepSeekAgentSDK`, uma classe que executa loops de agente de vários turnos com os modelos da DeepSeek. O chat com a DeepSeek já é nativo do OMPv1 e não precisa deste pacote.

Este pacote não registra ferramentas OMP. Ele serve para quem quer usar a classe no próprio código.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/deepseek
```

## Uso no seu código

```typescript
import { DeepSeekAgentSDK } from "@omp-provider-capabilities/deepseek";

const agent = new DeepSeekAgentSDK(apiKey);
const result = await agent.run("Explain this error", { model: "deepseek-v4-pro" });
console.log(result.error ?? result.output);
```

Passe a chave de API no construtor: a classe não lê variáveis de ambiente. Em `run()`, você também pode informar `instruction`, `tools`, `maxTurns` (10 por padrão) e `history`. Para continuar a conversa, passe `result.history` na próxima execução, inclusive com a classe de outro provedor.

## Limites e avisos

- O limite de saída é de 16.000 tokens por resposta, incluindo o raciocínio.
- Se o histórico tiver respostas de outro provedor e houver ferramentas, o raciocínio é desativado, porque a DeepSeek rejeitaria a requisição.
- A opção `agentSdk.enabled` aparece nas configurações do plugin, mas o código atual não a consulta.

Para controlar o DeepSeek Harness, instale [dsh](dsh.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/deepseek/)
