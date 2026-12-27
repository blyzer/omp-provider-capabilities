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
| `copilot_spawn` | Inicia uma sessão do Copilot. Recebe `task` e, opcionalmente, `workspacePath` e `model` |
| `copilot_status` | Informa o estado; quando a sessão termina, inclui a resposta ou o erro |
| `copilot_cancel` | Cancela uma sessão em execução |

Com `copilot.enabled` em `false`, as ferramentas do pacote não são registradas. Para desativá-la, use `omp plugin config set @omp-provider-capabilities/copilot copilot.enabled false` ou a tela de configurações de plugins e reinicie o OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {copilot: {enabled: false}}` em `~/.omp/agent/config.yml`.

## Uso no seu código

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
```

Use `adapter.cancel(session)` para cancelar e `adapter.dispose()` para liberar os recursos.

## Limites e avisos

- **As ferramentas recusam os pedidos de permissão do Copilot**, porque ninguém pode respondê-los, e `copilot_status` os mostra em `declinedPermissions`. Para aprovar todos sem perguntar, use `omp plugin config set @omp-provider-capabilities/copilot copilot.permissions approve` e reinicie o OMP; faça isso apenas se for aceitável em todos os seus projetos. As solicitações que uma política reserva a uma pessoa continuam sendo recusadas. Os arquivos de um projeto e as variáveis de ambiente não podem mudar essa opção. Se os arquivos `.env` de um projeto definirem uma variável que decide onde ficam os arquivos do OMP, como `HOME` ou `XDG_DATA_HOME`, os pedidos são sempre recusados nesse projeto. O mesmo acontece no Linux depois de `/fork` ou `/restart` se você guarda os arquivos do OMP fora de `~/.omp`, e em qualquer sistema se `PI_CODING_AGENT_DIR` tiver um caminho relativo, ou `XDG_DATA_HOME` um que leve a uma pasta com arquivos do OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {copilot: {permissions: approve}}` em `~/.omp/agent/config.yml`.
- No seu código, `createCopilotAdapter()` espera a sua resposta: leia `status().pendingApprovals` e responda com `approve()`, ou passe `permissions: "decline"` ou `"approve"`.
- Aceita sessões simultâneas, mas não sessões persistentes nem retomada.
- Informe o modelo em `model`, com os identificadores do Copilot. Sem ele, o Copilot usa o modelo padrão dele.
- `copilot_status` traz o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar no meio, `output` pode estar incompleto. O campo `usage` soma os tokens e as requisições de todas as chamadas ao modelo, inclusive as dos subagentes. `inputTokens` inclui os tokens em cache. Não inclui o custo, porque o Copilot não o informa em dólares.

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/copilot/)
