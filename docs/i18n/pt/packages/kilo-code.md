# @omp-provider-capabilities/kilo-code

Permite ao OMPv1 controlar o Kilo Code como agente de programação externo. O adaptador executa `kilo acp` e comunica com ele através do cliente ACP partilhado do pacote [harness](harness.md).

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `kilo_code_spawn` | Inicia uma sessão do Kilo Code. Recebe `task` e, opcionalmente, `workspacePath` |
| `kilo_code_status` | Consulta o estado de uma sessão, a partir do `sessionId` |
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

O pacote declara esta definição, mas o seu código não a consulta: alterá-la não desativa as ferramentas. Para as desativar, desinstale o pacote.

## A ter em conta

- As ferramentas OMP não respondem aos pedidos de permissão do agente. Configure as permissões na própria CLI.
- `kilo_code_status` devolve o estado e a duração da sessão, não o texto da resposta. Para ler as mensagens no seu código, use `events()` do adaptador.
- Os tokens aparecem sempre como 0: o adaptador não os contabiliza.
- O agente depende da ligação stdio ao OMP e termina com ele. Não serve para trabalho autónomo em segundo plano.
- O adaptador sabe retomar sessões, mas as ferramentas OMP não expõem essa função.
- A CLI tem também os modos servidor (`kilo serve`), ligação a um servidor (`kilo attach`) e relay remoto (`kilo remote`).

[README do pacote (em inglês)](../../../../packages/kilo-code/README.md) · [Índice](../INDEX.md)
