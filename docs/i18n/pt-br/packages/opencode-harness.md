# @omp-provider-capabilities/opencode-harness

Permite que o OMPv1 controle o OpenCode como agente de programação externo, por meio do `@opencode/sdk` oficial.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/opencode-harness
cd ~/.omp/plugins
npm install @opencode/sdk
```

Execute o `npm install` dentro de `~/.omp/plugins`; em outro diretório, o plugin não encontra o SDK.

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `opencode_spawn` | Inicia uma sessão do OpenCode. Recebe `task` e, opcionalmente, `workspacePath` e `model` |
| `opencode_status` | Informa o estado; quando a sessão termina, inclui a resposta ou o erro |
| `opencode_cancel` | Cancela uma sessão em execução |

## Pré-requisitos

- `@opencode/sdk`, dependência peer opcional.
- CLI do OpenCode instalada e autenticada.

Com `opencodeHarness.enabled` em `false`, as ferramentas do pacote não são registradas. Para desativá-la, use `omp plugin config set @omp-provider-capabilities/opencode-harness opencodeHarness.enabled false` ou a tela de configurações de plugins e reinicie o OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {opencode-harness: {enabled: false}}` em `~/.omp/agent/config.yml`.

## Limites e avisos

- Se a configuração do OpenCode fizer o agente pedir permissão, **as ferramentas recusam**, porque ninguém pode responder, e `opencode_status` mostra o pedido em `declinedPermissions`. O agente continua sem essa permissão. Para permitir algo, defina-o como `allow` na configuração do OpenCode. As perguntas ao usuário também são descartadas.
- No código, `createOpenCodeAdapter()` espera sua resposta: leia `status().pendingApprovals` e responda com `approve()`, ou passe `permissions: "decline"` ou `"approve"`. Aprovar vale só para aquele pedido; recusar um recusa também os outros da mesma etapa.
- A sessão dura até que os subagentes dela e os comandos em segundo plano também terminem. Se só restarem comandos, ela espera até 10 minutos, porque um servidor nunca termina; depois o OpenCode os encerra. No código, isso muda com `shellWaitMs`.
- Informe o modelo em `model` como `provedor/modelo`, com os identificadores do OpenCode. Sem ele, é usado o que estiver configurado no OpenCode.
- `opencode_status` traz o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar no meio, `output` pode estar incompleto. O campo `usage` soma os tokens de todas as chamadas ao modelo, inclusive as dos subagentes, e em `requests` os passos dos agentes. Também soma o custo em dólares estimado pelo OpenCode. `inputTokens` não inclui os tokens em cache.

## Outros modos

O OpenCode também tem modo servidor (`opencode serve`), interface web (`opencode web`) e conexão a um servidor em execução. Este pacote não os utiliza.

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/opencode-harness/)
