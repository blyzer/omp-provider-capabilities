# @omp-provider-capabilities/grok-build

Permite ao OMPv1 controlar o Grok Build, da xAI, como agente de programação externo. O adaptador executa `grok agent stdio` e comunica com ele através do cliente ACP partilhado do pacote [harness](harness.md).

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `grok_build_spawn` | Inicia uma sessão do Grok Build. Recebe `task` e, opcionalmente, `workspacePath` |
| `grok_build_status` | Consulta o estado; quando a sessão termina, inclui a resposta ou o erro |
| `grok_build_cancel` | Cancela uma sessão em curso |

## Requisitos

- CLI instalada, autenticada e com `grok agent stdio` disponível
- Se o executável não estiver no PATH, indique o caminho em `GROK_BUILD_PATH`

## Instalação

```sh
omp plugin install @omp-provider-capabilities/grok-build
```

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `grok-build.enabled` | booleano | `true` |

Com `grok-build.enabled` a `false`, as ferramentas do pacote não são registadas. Para a desativar, use `omp plugin config set @omp-provider-capabilities/grok-build grok-build.enabled false` ou o ecrã de definições de plugins e reinicie o OMP. Se instalou com `scripts/install.sh`, defina antes `ompProviderCapabilities: {grok-build: {enabled: false}}` em `~/.omp/agent/config.yml`.

## A ter em conta

- As ferramentas recusam automaticamente os pedidos de permissão do agente, porque ninguém lhes pode responder, e `grok_build_status` mostra-os em `declinedPermissions`. Se o agente precisar dessas permissões, conceda-as antes na própria CLI.
- `grok_build_status` devolve o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar a meio, `output` pode estar incompleto.
- Os tokens só aparecem se o agente os comunicar; caso contrário, o valor é 0.
- O agente depende da ligação stdio ao OMP e termina com ele. Não serve para trabalho autónomo em segundo plano.
- O adaptador sabe retomar sessões, mas as ferramentas OMP não expõem essa função.
- Para execução autónoma, a CLI oferece o modo headless (`grok -p`), um servidor WebSocket (`grok agent serve`) e um relay. Os comandos estão na página do [harness](harness.md).

[README do pacote (em inglês)](../../../../packages/grok-build/README.md) · [Índice](../INDEX.md)
