# @omp-provider-capabilities/kilo-code

Permite ao OMPv1 controlar o Kilo Code como agente de programação externo. O adaptador executa `kilo acp` e comunica com ele através do cliente ACP partilhado do pacote [harness](harness.md).

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `kilo_code_spawn` | Inicia uma sessão do Kilo Code. Recebe `task` e, opcionalmente, `workspacePath` |
| `kilo_code_status` | Consulta o estado; quando a sessão termina, inclui a resposta ou o erro |
| `kilo_code_cancel` | Cancela uma sessão em curso |

## Requisitos

- CLI instalada, autenticada e com `kilo acp` disponível
- Se o executável não estiver no PATH, indique o caminho em `KILO_CODE_PATH`

## Instalação

```sh
omp plugin install @omp-provider-capabilities/kilo-code
```

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `kilo-code.enabled` | booleano | `true` |

Com `kilo-code.enabled` a `false`, as ferramentas do pacote não são registadas. Para a desativar, use `omp plugin config set @omp-provider-capabilities/kilo-code kilo-code.enabled false` ou o ecrã de definições de plugins e reinicie o OMP. Se instalou com `scripts/install.sh`, defina antes `ompProviderCapabilities: {kilo-code: {enabled: false}}` em `~/.omp/agent/config.yml`.

## A ter em conta

- As ferramentas recusam automaticamente os pedidos de permissão do agente, porque ninguém lhes pode responder, e `kilo_code_status` mostra-os em `declinedPermissions`. Se o agente precisar dessas permissões, conceda-as antes na própria CLI.
- `kilo_code_status` devolve o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar a meio, `output` pode estar incompleto.
- Os tokens só aparecem se o agente os comunicar; caso contrário, o valor é 0.
- O agente depende da ligação stdio ao OMP e termina com ele. Não serve para trabalho autónomo em segundo plano.
- O adaptador sabe retomar sessões, mas as ferramentas OMP não expõem essa função.
- A CLI tem também os modos servidor (`kilo serve`), ligação a um servidor (`kilo attach`) e relay remoto (`kilo remote`).

[README do pacote (em inglês)](../../../../packages/kilo-code/README.md) · [Índice](../INDEX.md)
