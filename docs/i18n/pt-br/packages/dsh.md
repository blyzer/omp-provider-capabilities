# @omp-provider-capabilities/dsh

Permite que o OMPv1 controle o DeepSeek Harness (DSH) como agente de programação externo. O pacote executa `dsh acp` e se comunica com ele pelo cliente ACP compartilhado do [harness](harness.md).

## Instalação

```sh
omp plugin install @omp-provider-capabilities/dsh
```

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `dsh_spawn` | Inicia uma sessão do DeepSeek Harness (DSH). Recebe `task` e, opcionalmente, `workspacePath` |
| `dsh_status` | Informa o estado; quando a sessão termina, inclui a resposta ou o erro |
| `dsh_cancel` | Cancela uma sessão em execução |

## Pré-requisitos

- CLI do DSH instalada e autenticada, com `dsh acp` disponível.
- Se o executável não estiver no PATH, informe o caminho em `DSH_PATH`.

Com `dsh.enabled` em `false`, as ferramentas do pacote não são registradas. Para desativá-la, use `omp plugin config set @omp-provider-capabilities/dsh dsh.enabled false` ou a tela de configurações de plugins e reinicie o OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {dsh: {enabled: false}}` em `~/.omp/agent/config.yml`.

## Limites e avisos

- O agente roda como processo filho do OMP, ligado por stdio. Quando o OMP encerra a sessão, ele também para.
- As ferramentas recusam automaticamente os pedidos de permissão do agente, porque ninguém pode respondê-los, e `dsh_status` os lista em `declinedPermissions`. Se o agente precisar dessas permissões, conceda-as antes na própria CLI ou use `approve()` no adaptador.
- `dsh_status` traz o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar no meio, `output` pode estar incompleto. Os tokens só aparecem se o agente os informar; caso contrário, o valor é 0.
- Também só pelo código é possível retomar uma sessão, com `resume()`. O adaptador é criado com `createDshAdapter()`.

## Outros modos

Para CI ou execução em segundo plano, use a CLI diretamente com `dsh --profile headless`. Veja os comandos na [página do harness](harness.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/dsh/)
