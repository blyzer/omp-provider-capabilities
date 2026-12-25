# @omp-provider-capabilities/copilot

Permite que o OMPv1 controle o GitHub Copilot como agente de programação externo, por meio do `@microsoft/copilot-sdk` oficial.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/copilot
cd ~/.omp/plugins
npm install @microsoft/copilot-sdk
```

Execute o `npm install` dentro de `~/.omp/plugins`; em outro diretório, o plugin não encontra o SDK.

O SDK é uma dependência peer opcional, mas sem ele nenhuma sessão roda.

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `copilot_spawn` | Inicia uma sessão do Copilot. Recebe `task` e, opcionalmente, `workspacePath` |
| `copilot_status` | Informa o estado; quando a sessão termina, inclui a resposta ou o erro |
| `copilot_cancel` | Cancela uma sessão em execução |

A opção `copilot.enabled` aparece nas configurações do plugin, mas o código atual não a consulta. Para remover as ferramentas, desinstale o pacote.

## Uso no seu código

```typescript
import { createCopilotAdapter } from "@omp-provider-capabilities/copilot";

const adapter = createCopilotAdapter();
const session = await adapter.start({
  task: "Implement a binary search tree",
  workspacePath: "/path/to/project",
});

for await (const event of adapter.events(session)) {
  console.log(event.type, event);
}
```

Use `adapter.cancel(session)` para cancelar e `adapter.dispose()` para liberar os recursos.

## Limites e avisos

- O adaptador **aprova automaticamente todos os pedidos de permissão** do agente. Use-o em um diretório de trabalho em que isso seja aceitável.
- Aceita sessões simultâneas, mas não sessões persistentes nem retomada. A ferramenta `copilot_spawn` não permite escolher o modelo.
- `copilot_status` traz o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar no meio, `output` pode estar incompleto. O adaptador não mede os tokens, que aparecem sempre como 0.

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/copilot/)
