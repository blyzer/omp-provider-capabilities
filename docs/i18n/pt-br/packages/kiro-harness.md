# @omp-provider-capabilities/kiro-harness

Permite que o OMPv1 controle o Kiro como agente de programação externo. O pacote executa `kiro-cli acp` e se comunica com ele pelo cliente ACP compartilhado do [harness](harness.md).

## Instalação

```sh
omp plugin install @omp-provider-capabilities/kiro-harness
```

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `kiro_spawn` | Inicia uma sessão do Kiro. Recebe `task` e, opcionalmente, `workspacePath` |
| `kiro_status` | Informa o estado; quando a sessão termina, inclui a resposta ou o erro |
| `kiro_cancel` | Cancela uma sessão em execução |

## Pré-requisitos

- CLI do Kiro instalada e autenticada, com `kiro-cli acp` disponível.
- Se o executável não estiver no PATH, informe o caminho em `KIRO_PATH`.

Com `kiro-harness.enabled` em `false`, as ferramentas do pacote não são registradas. Para desativá-la, use `omp plugin config set @omp-provider-capabilities/kiro-harness kiro-harness.enabled false` ou a tela de configurações de plugins e reinicie o OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {kiro-harness: {enabled: false}}` em `~/.omp/agent/config.yml`.

## Limites e avisos

- O agente roda como processo filho do OMP, ligado por stdio. Quando o OMP encerra a sessão, ele também para.
- As ferramentas recusam automaticamente os pedidos de permissão do agente, porque ninguém pode respondê-los, e `kiro_status` os lista em `declinedPermissions`. Se o agente precisar dessas permissões, conceda-as antes na própria CLI ou use `approve()` no adaptador.
- `kiro_status` traz o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar no meio, `output` pode estar incompleto. Os tokens só aparecem se o agente os informar; caso contrário, o valor é 0.
- Também só pelo código é possível retomar uma sessão, com `resume()`. O adaptador é criado com `createKiroAdapter()`.

## Outros modos

Para CI/CD, a CLI tem um modo headless: `kiro-cli chat --no-interactive`. Este pacote não o utiliza.

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/kiro-harness/)
