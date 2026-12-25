# @omp-provider-capabilities/grok-build

Permite que o OMPv1 controle o Grok Build como agente de programação externo. O pacote executa `grok agent stdio` e se comunica com ele pelo cliente ACP compartilhado do [harness](harness.md).

## Instalação

```sh
omp plugin install @omp-provider-capabilities/grok-build
```

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `grok_build_spawn` | Inicia uma sessão do Grok Build. Recebe `task` e, opcionalmente, `workspacePath` |
| `grok_build_status` | Informa o estado; quando a sessão termina, inclui a resposta ou o erro |
| `grok_build_cancel` | Cancela uma sessão em execução |

## Pré-requisitos

- CLI do Grok Build instalada e autenticada, com `grok agent stdio` disponível.
- Se o executável não estiver no PATH, informe o caminho em `GROK_BUILD_PATH`.

Com `grok-build.enabled` em `false`, as ferramentas do pacote não são registradas. Para desativá-la, use `omp plugin config set @omp-provider-capabilities/grok-build grok-build.enabled false` ou a tela de configurações de plugins e reinicie o OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {grok-build: {enabled: false}}` em `~/.omp/agent/config.yml`.

## Limites e avisos

- O agente roda como processo filho do OMP, ligado por stdio. Quando o OMP encerra a sessão, ele também para.
- As ferramentas recusam automaticamente os pedidos de permissão do agente, porque ninguém pode respondê-los, e `grok_build_status` os lista em `declinedPermissions`. Se o agente precisar dessas permissões, conceda-as antes na própria CLI ou use `approve()` no adaptador.
- `grok_build_status` traz o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar no meio, `output` pode estar incompleto. Os tokens só aparecem se o agente os informar; caso contrário, o valor é 0.
- Também só pelo código é possível retomar uma sessão, com `resume()`. O adaptador é criado com `createGrokBuildAdapter()`.

## Outros modos

A CLI também tem modo headless (`grok -p`), servidor WebSocket (`grok agent serve`) e relay WebSocket, úteis para execução desacoplada. Este pacote não usa esses modos; veja os comandos na [página do harness](harness.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/grok-build/)
