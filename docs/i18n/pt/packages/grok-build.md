# @omp-provider-capabilities/grok-build

Permite ao OMPv1 controlar o Grok Build, da xAI, como agente de programação externo. O adaptador executa `grok agent stdio` e comunica com ele através do cliente ACP partilhado do pacote [harness](harness.md).

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `grok_build_spawn` | Inicia uma sessão do Grok Build. Recebe `task` e, opcionalmente, `workspacePath` |
| `grok_build_status` | Consulta o estado de uma sessão, a partir do `sessionId` |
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

O pacote declara esta definição, mas o seu código não a consulta: alterá-la não desativa as ferramentas. Para as desativar, desinstale o pacote.

## A ter em conta

- As ferramentas OMP não respondem aos pedidos de permissão do agente. Configure as permissões na própria CLI.
- `grok_build_status` devolve o estado e a duração da sessão, não o texto da resposta. Para ler as mensagens no seu código, use `events()` do adaptador.
- Os tokens aparecem sempre como 0: o adaptador não os contabiliza.
- O agente depende da ligação stdio ao OMP e termina com ele. Não serve para trabalho autónomo em segundo plano.
- O adaptador sabe retomar sessões, mas as ferramentas OMP não expõem essa função.
- Para execução autónoma, a CLI oferece o modo headless (`grok -p`), um servidor WebSocket (`grok agent serve`) e um relay. Os comandos estão na página do [harness](harness.md).

[README do pacote (em inglês)](../../../../packages/grok-build/README.md) · [Índice](../INDEX.md)
