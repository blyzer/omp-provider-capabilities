# @omp-provider-capabilities/opencode-harness

Permite ao OMPv1 controlar o OpenCode como agente de programação externo, através do cliente HTTP do `@opencode/sdk` oficial. Regista a duração e o consumo de tokens de cada sessão.

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `opencode_spawn` | Inicia uma sessão do OpenCode. Recebe `task` e, opcionalmente, `workspacePath` e `model` |
| `opencode_status` | Consulta o estado; quando a sessão termina, inclui a resposta ou o erro |
| `opencode_cancel` | Cancela uma sessão em curso |

## Requisitos

- `@opencode/sdk`, uma dependência peer opcional que se instala à parte (ver abaixo)
- CLI do OpenCode instalada e autenticada

## Instalação

```sh
omp plugin install @omp-provider-capabilities/opencode-harness
cd ~/.omp/plugins
npm install @opencode/sdk
```

Execute o `npm install` dentro de `~/.omp/plugins`; noutro diretório, o plugin não encontra o SDK.

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `opencodeHarness.enabled` | booleano | `true` |

Com `opencodeHarness.enabled` a `false`, as ferramentas do pacote não são registadas. Para a desativar, use `omp plugin config set @omp-provider-capabilities/opencode-harness opencodeHarness.enabled false` ou o ecrã de definições de plugins e reinicie o OMP. Se instalou com `scripts/install.sh`, defina antes `ompProviderCapabilities: {opencode-harness: {enabled: false}}` em `~/.omp/agent/config.yml`.

## A ter em conta

- Se a configuração do OpenCode fizer o agente pedir permissão, **as ferramentas recusam**, porque ninguém pode responder, e `opencode_status` mostra o pedido em `declinedPermissions`. O agente continua sem essa permissão. Para permitir algo, defina-o como `allow` na configuração do OpenCode. As perguntas ao utilizador também são dispensadas.
- A partir de código, `createOpenCodeAdapter()` espera pela sua resposta: leia `status().pendingApprovals` e responda com `approve()`, ou passe `permissions: "decline"` ou `"approve"`. Aprovar vale só para esse pedido; recusar um recusa também os outros do mesmo passo.
- A sessão dura até terminarem também os seus subagentes e os comandos em segundo plano. Se só restarem comandos, espera até 10 minutos, porque um servidor nunca termina; depois o OpenCode para-os. A partir de código, isso muda-se com `shellWaitMs`.
- Indique o modelo em `model` como `fornecedor/modelo`, com os identificadores do OpenCode. Se não o indicar, é usado o que estiver configurado no OpenCode.
- `opencode_status` devolve o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar a meio, `output` pode estar incompleto.
- `usage` soma os tokens de todas as chamadas ao modelo, incluindo as dos subagentes, e em `requests` os passos dos agentes. Soma também o custo em dólares estimado pelo OpenCode. `inputTokens` não inclui os tokens em cache.

## Outros modos da CLI

Fora deste adaptador, o OpenCode pode também funcionar como servidor (`opencode serve`) ou com interface Web (`opencode web`).

[README do pacote (em inglês)](../../../../packages/opencode-harness/README.md) · [Índice](../INDEX.md)
