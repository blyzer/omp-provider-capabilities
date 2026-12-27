# @omp-provider-capabilities/muse-code-harness

Permite ao OMPv1 controlar o Muse Code, da Meta, como agente de programação externo, através do `@muse-code/sdk` oficial e do Muse Session Protocol (MSP).

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `muse_code_spawn` | Inicia uma sessão do Muse Code. Recebe `task` e, opcionalmente, `workspacePath` e `model` |
| `muse_code_status` | Consulta o estado; quando a sessão termina, inclui a resposta ou o erro |
| `muse_code_cancel` | Cancela uma sessão em curso |

## Requisitos

- `@muse-code/sdk`, uma dependência peer opcional que se instala à parte (ver abaixo)
- CLI do Muse Code instalada e autenticada

## Instalação

```sh
omp plugin install @omp-provider-capabilities/muse-code-harness
cd ~/.omp/plugins
npm install @muse-code/sdk
```

Execute o `npm install` dentro de `~/.omp/plugins`; noutro diretório, o plugin não encontra o SDK.

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `museCodeHarness.enabled` | booleano | `true` |
| `museCodeHarness.permissions` | `decline` / `approve` | `decline` |

Com `museCodeHarness.enabled` a `false`, as ferramentas do pacote não são registadas. Para a desativar, use `omp plugin config set @omp-provider-capabilities/muse-code-harness museCodeHarness.enabled false` ou o ecrã de definições de plugins e reinicie o OMP. Se instalou com `scripts/install.sh`, defina antes `ompProviderCapabilities: {muse-code-harness: {enabled: false}}` em `~/.omp/agent/config.yml`.

## A ter em conta

- **As ferramentas recusam os pedidos de permissão do Muse Code**, porque ninguém lhes pode responder, e `muse_code_status` mostra-os em `declinedPermissions`. Para os aprovar todos sem perguntar, use `omp plugin config set @omp-provider-capabilities/muse-code-harness museCodeHarness.permissions approve` e reinicie o OMP; faça-o apenas se isso for aceitável em todos os seus projetos. Os pedidos que uma política reserva a uma pessoa continuam a ser recusados. Os ficheiros de um projeto e as variáveis de ambiente não podem alterar esta definição. Se os ficheiros `.env` de um projeto definirem uma variável que decide onde estão os ficheiros do OMP, como `HOME` ou `XDG_DATA_HOME`, os pedidos são sempre recusados nesse projeto. O mesmo acontece no Linux depois de `/fork` ou `/restart` se guardar os ficheiros do OMP fora de `~/.omp`, e em qualquer sistema se `PI_CODING_AGENT_DIR` contiver um caminho relativo, ou `XDG_DATA_HOME` um que leve a uma pasta com ficheiros do OMP. Se instalou com `scripts/install.sh`, defina antes `ompProviderCapabilities: {muse-code-harness: {permissions: approve}}` em `~/.omp/agent/config.yml`.
- No seu código, `createMuseCodeAdapter()` espera pela sua resposta: leia `status().pendingApprovals` e responda com `approve()`, ou passe `permissions: "decline"` ou `"approve"`.
- Indique o modelo em `model`, com os identificadores do Muse Code. Se não o indicar, o Muse Code usa o seu modelo predefinido.
- O agente não para para fazer perguntas, porque ninguém lhes pode responder.
- `muse_code_status` devolve o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar a meio, `output` pode estar incompleto.
- O adaptador consegue retomar sessões existentes, mas só a partir do seu próprio código: nenhuma das três ferramentas o faz.

[README do pacote (em inglês)](../../../../packages/muse-code-harness/README.md) · [Índice](../INDEX.md)
