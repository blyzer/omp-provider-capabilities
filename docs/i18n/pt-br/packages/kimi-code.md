# @omp-provider-capabilities/kimi-code

Permite que o OMPv1 controle o Kimi Code como agente de programação externo. O pacote executa `kimi acp` e se comunica com ele pelo cliente ACP compartilhado do [harness](harness.md).

## Instalação

```sh
omp plugin install @omp-provider-capabilities/kimi-code
```

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `kimi_code_spawn` | Inicia uma sessão do Kimi Code. Recebe `task` e, opcionalmente, `workspacePath` |
| `kimi_code_status` | Informa o estado; quando a sessão termina, inclui a resposta ou o erro |
| `kimi_code_cancel` | Cancela uma sessão em execução |

## Pré-requisitos

- CLI do Kimi Code instalada e autenticada, com `kimi acp` disponível.
- Se o executável não estiver no PATH, informe o caminho em `KIMI_CODE_PATH`.

Com `kimi-code.enabled` em `false`, as ferramentas do pacote não são registradas. Para desativá-la, use `omp plugin config set @omp-provider-capabilities/kimi-code kimi-code.enabled false` ou a tela de configurações de plugins e reinicie o OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {kimi-code: {enabled: false}}` em `~/.omp/agent/config.yml`.

## Limites e avisos

- O agente roda como processo filho do OMP, ligado por stdio. Quando o OMP encerra a sessão, ele também para.
- As ferramentas recusam automaticamente os pedidos de permissão do agente, porque ninguém pode respondê-los, e `kimi_code_status` os lista em `declinedPermissions`. Se o agente precisar dessas permissões, conceda-as antes na própria CLI ou use `approve()` no adaptador.
- `kimi_code_status` traz o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar no meio, `output` pode estar incompleto. Os tokens só aparecem se o agente os informar; caso contrário, o valor é 0.
- Também só pelo código é possível retomar uma sessão, com `resume()`. O adaptador é criado com `createKimiCodeAdapter()`.

## Outros modos

A CLI também oferece um servidor web com API REST e WebSocket (`kimi web`) e um modo headless (`kimi -p`). Este pacote não os utiliza.

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/kimi-code/)
