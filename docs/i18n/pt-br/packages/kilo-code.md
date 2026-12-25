# @omp-provider-capabilities/kilo-code

Permite que o OMPv1 controle o Kilo Code como agente de programação externo. O pacote executa `kilo acp` e se comunica com ele pelo cliente ACP compartilhado do [harness](harness.md).

## Instalação

```sh
omp plugin install @omp-provider-capabilities/kilo-code
```

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `kilo_code_spawn` | Inicia uma sessão do Kilo Code. Recebe `task` e, opcionalmente, `workspacePath` |
| `kilo_code_status` | Informa o estado; quando a sessão termina, inclui a resposta ou o erro |
| `kilo_code_cancel` | Cancela uma sessão em execução |

## Pré-requisitos

- CLI do Kilo Code instalada e autenticada, com `kilo acp` disponível.
- Se o executável não estiver no PATH, informe o caminho em `KILO_CODE_PATH`.

Com `kilo-code.enabled` em `false`, as ferramentas do pacote não são registradas. Para desativá-la, use `omp plugin config set @omp-provider-capabilities/kilo-code kilo-code.enabled false` ou a tela de configurações de plugins e reinicie o OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {kilo-code: {enabled: false}}` em `~/.omp/agent/config.yml`.

## Limites e avisos

- O agente roda como processo filho do OMP, ligado por stdio. Quando o OMP encerra a sessão, ele também para.
- As ferramentas recusam automaticamente os pedidos de permissão do agente, porque ninguém pode respondê-los, e `kilo_code_status` os lista em `declinedPermissions`. Se o agente precisar dessas permissões, conceda-as antes na própria CLI ou use `approve()` no adaptador.
- `kilo_code_status` traz o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar no meio, `output` pode estar incompleto. Os tokens só aparecem se o agente os informar; caso contrário, o valor é 0.
- Também só pelo código é possível retomar uma sessão, com `resume()`. O adaptador é criado com `createKiloCodeAdapter()`.

## Outros modos

A CLI também tem modo servidor (`kilo serve`), conexão a um servidor em execução (`kilo attach`) e relay remoto (`kilo remote`). Este pacote não os utiliza.

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/kilo-code/)
