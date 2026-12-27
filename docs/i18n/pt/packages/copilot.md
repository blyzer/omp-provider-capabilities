# @omp-provider-capabilities/copilot

Permite ao OMPv1 controlar o GitHub Copilot como agente externo, através do `@microsoft/copilot-sdk` oficial. Suporta eventos estruturados e várias sessões em simultâneo.

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `copilot_spawn` | Inicia uma sessão do Copilot. Recebe `task` e, opcionalmente, `workspacePath` e `model` |
| `copilot_status` | Consulta o estado; quando a sessão termina, inclui a resposta ou o erro |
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

const adapter = createCopilotAdapter({ permissions: "decline" });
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
| `copilot.permissions` | `decline` / `approve` | `decline` |

Com `copilot.enabled` a `false`, as ferramentas do pacote não são registadas. Para a desativar, use `omp plugin config set @omp-provider-capabilities/copilot copilot.enabled false` ou o ecrã de definições de plugins e reinicie o OMP. Se instalou com `scripts/install.sh`, defina antes `ompProviderCapabilities: {copilot: {enabled: false}}` em `~/.omp/agent/config.yml`.

## A ter em conta

- **As ferramentas recusam os pedidos de permissão do Copilot**, porque ninguém lhes pode responder, e `copilot_status` mostra-os em `declinedPermissions`. Para os aprovar todos sem perguntar, use `omp plugin config set @omp-provider-capabilities/copilot copilot.permissions approve` e reinicie o OMP; faça-o apenas se isso for aceitável em todos os seus projetos. Os pedidos que uma política reserva a uma pessoa continuam a ser recusados. Os ficheiros de um projeto e as variáveis de ambiente não podem alterar esta definição. Se os ficheiros `.env` de um projeto definirem uma variável que decide onde estão os ficheiros do OMP, como `HOME` ou `XDG_DATA_HOME`, os pedidos são sempre recusados nesse projeto. O mesmo acontece no Linux depois de `/fork` ou `/restart` se guardar os ficheiros do OMP fora de `~/.omp`, e em qualquer sistema se `PI_CODING_AGENT_DIR` contiver um caminho relativo, ou `XDG_DATA_HOME` um que leve a uma pasta com ficheiros do OMP. Se instalou com `scripts/install.sh`, defina antes `ompProviderCapabilities: {copilot: {permissions: approve}}` em `~/.omp/agent/config.yml`.
- No seu código, `createCopilotAdapter()` espera pela sua resposta: leia `status().pendingApprovals` e responda com `approve()`, ou passe `permissions: "decline"` ou `"approve"`.
- `copilot_status` devolve o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar a meio, `output` pode estar incompleto.
- `usage` soma os tokens e os pedidos de todas as chamadas ao modelo, incluindo as dos subagentes. `inputTokens` inclui os tokens em cache. Não inclui o custo, porque o Copilot não o indica em dólares.
- As sessões não são persistentes nem podem ser retomadas.
- Indique o modelo em `model`, com os identificadores do Copilot. Se não o indicar, o Copilot usa o seu modelo predefinido.

[README do pacote (em inglês)](../../../../packages/copilot/README.md) · [Índice](../INDEX.md)
