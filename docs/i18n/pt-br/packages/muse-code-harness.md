# @omp-provider-capabilities/muse-code-harness

Permite que o OMPv1 controle o Muse Code, da Meta, como agente de programação externo. Usa o `@muse-code/sdk` oficial e o Muse Session Protocol (MSP).

## Instalação

```sh
omp plugin install @omp-provider-capabilities/muse-code-harness
cd ~/.omp/plugins
npm install @muse-code/sdk
```

Execute o `npm install` dentro de `~/.omp/plugins`; em outro diretório, o plugin não encontra o SDK.

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `muse_code_spawn` | Inicia uma sessão do Muse Code. Recebe `task` e, opcionalmente, `workspacePath` e `model` |
| `muse_code_status` | Informa o estado; quando a sessão termina, inclui a resposta ou o erro |
| `muse_code_cancel` | Cancela uma sessão em execução |

## Pré-requisitos

- `@muse-code/sdk`, dependência peer opcional.
- CLI `muse` instalada e autenticada.

Com `museCodeHarness.enabled` em `false`, as ferramentas do pacote não são registradas. Para desativá-la, use `omp plugin config set @omp-provider-capabilities/muse-code-harness museCodeHarness.enabled false` ou a tela de configurações de plugins e reinicie o OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {muse-code-harness: {enabled: false}}` em `~/.omp/agent/config.yml`.

## Limites e avisos

- **As ferramentas recusam os pedidos de permissão do Muse Code**, porque ninguém pode respondê-los, e `muse_code_status` os mostra em `declinedPermissions`. Para aprovar todos sem perguntar, use `omp plugin config set @omp-provider-capabilities/muse-code-harness museCodeHarness.permissions approve` e reinicie o OMP; faça isso apenas se for aceitável em todos os seus projetos. As solicitações que uma política reserva a uma pessoa continuam sendo recusadas. Os arquivos de um projeto e as variáveis de ambiente não podem mudar essa opção. Se os arquivos `.env` de um projeto definirem uma variável que decide onde ficam os arquivos do OMP, como `HOME` ou `XDG_DATA_HOME`, os pedidos são sempre recusados nesse projeto. O mesmo acontece no Linux depois de `/fork` ou `/restart` se você guarda os arquivos do OMP fora de `~/.omp`, e em qualquer sistema se `PI_CODING_AGENT_DIR` tiver um caminho relativo, ou `XDG_DATA_HOME` um que leve a uma pasta com arquivos do OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {muse-code-harness: {permissions: approve}}` em `~/.omp/agent/config.yml`.
- No seu código, `createMuseCodeAdapter()` espera a sua resposta: leia `status().pendingApprovals` e responda com `approve()`, ou passe `permissions: "decline"` ou `"approve"`.
- Informe o modelo em `model`, com os identificadores do Muse Code. Sem ele, o Muse Code usa o modelo padrão dele.
- O agente não para para fazer perguntas, porque ninguém pode respondê-las.
- `muse_code_status` traz o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar no meio, `output` pode estar incompleto.

Para um loop de agente com modelos Muse no seu código, veja [meta](meta.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/muse-code-harness/)
