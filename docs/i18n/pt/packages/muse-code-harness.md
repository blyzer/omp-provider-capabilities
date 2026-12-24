# @omp-provider-capabilities/muse-code-harness

Permite ao OMPv1 controlar o Muse Code, da Meta, como agente de programação externo, através do `@muse-code/sdk` oficial e do Muse Session Protocol (MSP).

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `muse_code_spawn` | Inicia uma sessão do Muse Code. Recebe `task` e, opcionalmente, `workspacePath` |
| `muse_code_status` | Consulta o estado de uma sessão, a partir do `sessionId` |
| `muse_code_cancel` | Cancela uma sessão em curso |

## Requisitos

- `@muse-code/sdk`, uma dependência peer opcional que se instala à parte (ver abaixo)
- CLI do Muse Code instalada e autenticada

## Instalação

```sh
omp plugin install @omp-provider-capabilities/muse-code-harness
cd ~/.omp/plugins
npm install @muse-code/sdk
```

Execute o `npm install` dentro de `~/.omp/plugins`; noutro diretório, o plugin não encontra o SDK.

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `museCodeHarness.enabled` | booleano | `true` |

O pacote declara esta definição, mas o seu código não a consulta: alterá-la não desativa as ferramentas. Para as desativar, desinstale o pacote.

## A ter em conta

- Quando o Muse Code pede uma aprovação, o adaptador **escolhe automaticamente a primeira opção**, sem o consultar. Use-o apenas em diretórios onde isso seja aceitável.
- `muse_code_status` devolve o estado e o consumo da sessão, não o texto da resposta. Para ler as mensagens no seu código, use `events()` do adaptador.
- O adaptador consegue retomar sessões existentes, mas só a partir do seu próprio código: nenhuma das três ferramentas o faz.

[README do pacote (em inglês)](../../../../packages/muse-code-harness/README.md) · [Índice](../INDEX.md)
