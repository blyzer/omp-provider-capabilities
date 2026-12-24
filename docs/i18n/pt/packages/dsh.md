# @omp-provider-capabilities/dsh

Permite ao OMPv1 controlar o DeepSeek Harness (DSH) como agente de programação externo. O adaptador executa `dsh acp` e comunica com ele através do cliente ACP partilhado do pacote [harness](harness.md).

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `dsh_spawn` | Inicia uma sessão do DeepSeek Harness (DSH). Recebe `task` e, opcionalmente, `workspacePath` |
| `dsh_status` | Consulta o estado de uma sessão, a partir do `sessionId` |
| `dsh_cancel` | Cancela uma sessão em curso |

## Requisitos

- CLI instalada, autenticada e com `dsh acp` disponível
- Se o executável não estiver no PATH, indique o caminho em `DSH_PATH`

## Instalação

```sh
omp plugin install @omp-provider-capabilities/dsh
```

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `dsh.enabled` | booleano | `true` |

O pacote declara esta definição, mas o seu código não a consulta: alterá-la não desativa as ferramentas. Para as desativar, desinstale o pacote.

## A ter em conta

- As ferramentas OMP não respondem aos pedidos de permissão do agente. Configure as permissões na própria CLI.
- `dsh_status` devolve o estado e a duração da sessão, não o texto da resposta. Para ler as mensagens no seu código, use `events()` do adaptador.
- Os tokens aparecem sempre como 0: o adaptador não os contabiliza.
- O agente depende da ligação stdio ao OMP e termina com ele. Não serve para trabalho autónomo em segundo plano.
- O adaptador sabe retomar sessões, mas as ferramentas OMP não expõem essa função.
- Para CI ou execução autónoma, use `dsh --profile headless`. Os comandos estão na página do [harness](harness.md).

[README do pacote (em inglês)](../../../../packages/dsh/README.md) · [Índice](../INDEX.md)
