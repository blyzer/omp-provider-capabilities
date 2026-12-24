# @omp-provider-capabilities/copilot

Permite ao OMPv1 controlar o GitHub Copilot como agente externo, através do `@microsoft/copilot-sdk` oficial. Suporta eventos estruturados e várias sessões em simultâneo.

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `copilot_spawn` | Inicia uma sessão do Copilot. Recebe `task` e, opcionalmente, `workspacePath` |
| `copilot_status` | Consulta o estado de uma sessão, a partir do `sessionId` |
| `copilot_cancel` | Cancela uma sessão em curso |

## Instalação

```sh
omp plugin install @omp-provider-capabilities/copilot
cd ~/.omp/plugins
npm install @microsoft/copilot-sdk
```

Execute o `npm install` dentro de `~/.omp/plugins`; noutro diretório, o plugin não encontra o SDK.

O SDK é uma dependência opcional, mas o adaptador não funciona sem ele.

## Usar no seu código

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

await adapter.dispose();
```

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `copilot.enabled` | booleano | `true` |

O pacote declara esta definição, mas o seu código não a consulta: alterá-la não desativa as ferramentas. Para as desativar, desinstale o pacote.

## A ter em conta

- O adaptador **aprova automaticamente todos os pedidos de permissão** do Copilot. Use-o apenas em diretórios onde isso seja aceitável.
- `copilot_status` devolve o estado e a duração da sessão, não o texto da resposta. Para ler as mensagens no seu código, use `events()` do adaptador.
- Os tokens aparecem sempre como 0: o adaptador não os contabiliza.
- As sessões não são persistentes nem podem ser retomadas. As ferramentas OMP não permitem escolher o modelo.

[README do pacote (em inglês)](../../../../packages/copilot/README.md) · [Índice](../INDEX.md)
