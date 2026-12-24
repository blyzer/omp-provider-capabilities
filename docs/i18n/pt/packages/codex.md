# @omp-provider-capabilities/codex

Permite ao OMPv1 controlar o Codex como agente externo, através do `@openai/codex-sdk` oficial. Não é um segundo fornecedor de chat: para inferência, o OMP já tem os `openai-codex-*` nativos.

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `codex_spawn` | Inicia uma sessão do Codex. Recebe `task` e, opcionalmente, `workspacePath` e `model` |
| `codex_status` | Consulta o estado de uma sessão, a partir do `sessionId` |
| `codex_cancel` | Cancela uma sessão em curso |

## Instalação

```sh
omp plugin install @omp-provider-capabilities/codex
cd ~/.omp/plugins
npm install @openai/codex-sdk
```

Execute o `npm install` dentro de `~/.omp/plugins`; noutro diretório, o plugin não encontra o SDK.

## Autenticação

Inicie sessão na CLI do Codex ou com a sua conta ChatGPT, ou defina `OPENAI_API_KEY`. Na falta desta, é usada `CODEX_API_KEY`.

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `codex.enabled` | booleano | `true` |

O pacote declara esta definição, mas o seu código não a consulta: alterá-la não desativa as ferramentas. Para as desativar, desinstale o pacote.

## A ter em conta

- As ferramentas OMP não respondem a pedidos de aprovação do Codex, e o adaptador não define nenhuma política: aplica-se a configuração do próprio Codex.
- O adaptador desativa a verificação de repositório Git do Codex, por isso a sessão também corre em diretórios sem controlo de versões.
- `codex_status` devolve o estado e o consumo da sessão, não o texto da resposta. Para ler as mensagens no seu código, use `events()` do adaptador.

[README do pacote (em inglês)](../../../../packages/codex/README.md) · [Índice](../INDEX.md)
