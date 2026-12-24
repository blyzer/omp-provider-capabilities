# @omp-provider-capabilities/kiro-harness

Permite ao OMPv1 controlar o Kiro como agente de programação externo. O adaptador executa `kiro-cli acp` e comunica com ele através do cliente ACP partilhado do pacote [harness](harness.md).

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `kiro_spawn` | Inicia uma sessão do Kiro. Recebe `task` e, opcionalmente, `workspacePath` |
| `kiro_status` | Consulta o estado de uma sessão, a partir do `sessionId` |
| `kiro_cancel` | Cancela uma sessão em curso |

## Requisitos

- CLI instalada, autenticada e com `kiro-cli acp` disponível
- Se o executável não estiver no PATH, indique o caminho em `KIRO_PATH`

## Instalação

```sh
omp plugin install @omp-provider-capabilities/kiro-harness
```

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `kiro-harness.enabled` | booleano | `true` |

O pacote declara esta definição, mas o seu código não a consulta: alterá-la não desativa as ferramentas. Para as desativar, desinstale o pacote.

## A ter em conta

- As ferramentas OMP não respondem aos pedidos de permissão do agente. Configure as permissões na própria CLI.
- `kiro_status` devolve o estado e a duração da sessão, não o texto da resposta. Para ler as mensagens no seu código, use `events()` do adaptador.
- Os tokens aparecem sempre como 0: o adaptador não os contabiliza.
- O agente depende da ligação stdio ao OMP e termina com ele. Não serve para trabalho autónomo em segundo plano.
- O adaptador sabe retomar sessões, mas as ferramentas OMP não expõem essa função.
- Para CI/CD, a CLI tem um modo headless: `kiro-cli chat --no-interactive`.

[README do pacote (em inglês)](../../../../packages/kiro-harness/README.md) · [Índice](../INDEX.md)
