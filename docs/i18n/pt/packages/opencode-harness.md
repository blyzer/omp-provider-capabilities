# @omp-provider-capabilities/opencode-harness

Permite ao OMPv1 controlar o OpenCode como agente de programação externo, através do cliente HTTP do `@opencode/sdk` oficial. Regista a duração de cada sessão, mas não o consumo de tokens.

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `opencode_spawn` | Inicia uma sessão do OpenCode. Recebe `task` e, opcionalmente, `workspacePath` |
| `opencode_status` | Consulta o estado de uma sessão, a partir do `sessionId` |
| `opencode_cancel` | Cancela uma sessão em curso |

## Requisitos

- `@opencode/sdk`, uma dependência peer opcional que se instala à parte (ver abaixo)
- CLI do OpenCode instalada e autenticada

## Instalação

```sh
omp plugin install @omp-provider-capabilities/opencode-harness
cd ~/.omp/plugins
npm install @opencode/sdk
```

Execute o `npm install` dentro de `~/.omp/plugins`; noutro diretório, o plugin não encontra o SDK.

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `opencodeHarness.enabled` | booleano | `true` |

O pacote declara esta definição, mas o seu código não a consulta: alterá-la não desativa as ferramentas. Para as desativar, desinstale o pacote.

## A ter em conta

- As ferramentas OMP não respondem aos pedidos de permissão do OpenCode. Configure as permissões no próprio OpenCode.
- O modelo usado é o que estiver configurado no OpenCode.
- `opencode_status` devolve o estado e a duração da sessão, não o texto da resposta. Para ler as mensagens no seu código, use `events()` do adaptador.
- Os tokens aparecem sempre como 0: o adaptador não os contabiliza.

## Outros modos da CLI

Fora deste adaptador, o OpenCode pode também funcionar como servidor (`opencode serve`) ou com interface Web (`opencode web`).

[README do pacote (em inglês)](../../../../packages/opencode-harness/README.md) · [Índice](../INDEX.md)
