# @omp-provider-capabilities/claude-code

Permite ao OMPv1 controlar o Claude Code como agente de programação externo, através do `@anthropic-ai/claude-agent-sdk` oficial. Os eventos são convertidos para o formato comum dos harnesses.

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `claude_code_spawn` | Inicia uma sessão do Claude Code. Recebe `task` e, opcionalmente, `workspacePath` |
| `claude_code_status` | Consulta o estado de uma sessão, a partir do `sessionId` |
| `claude_code_cancel` | Cancela uma sessão em curso |

## Requisitos

- `ANTHROPIC_API_KEY` definida. É obrigatória: ter sessão iniciada na CLI do Claude Code não chega
- `@anthropic-ai/claude-agent-sdk`, uma dependência peer opcional que se instala à parte (ver abaixo)
- CLI do Claude Code instalada

## Instalação

```sh
omp plugin install @omp-provider-capabilities/claude-code
cd ~/.omp/plugins
npm install @anthropic-ai/claude-agent-sdk
```

Execute o `npm install` dentro de `~/.omp/plugins`; noutro diretório, o plugin não encontra o SDK.

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `claudeCode.enabled` | booleano | `true` |
| `claudeCode.model` | texto | vazio |

O pacote declara estas definições, mas o seu código não as consulta: alterá-las não desativa as ferramentas. Para as desativar, desinstale o pacote.

## A ter em conta

- As sessões usam o modo de permissões `acceptEdits`: **o Claude Code edita ficheiros sem pedir confirmação**. Indique em `workspacePath` um diretório onde isso seja aceitável.
- As ferramentas OMP não respondem aos outros pedidos de permissão do Claude Code. Configure as permissões no próprio Claude Code.
- Cada sessão tem, no máximo, 50 interações.
- `claude_code_status` devolve o estado e a duração da sessão, não o texto da resposta. Para ler as mensagens no seu código, use `events()` do adaptador.
- Os tokens e o custo aparecem sempre como 0.
- `claude_code_spawn` aceita um parâmetro `model`, mas não o transmite ao Claude Code.
- Não é possível enviar mais instruções a uma sessão em curso nem retomá-la. Para continuar o trabalho, inicie outra sessão.

[README do pacote (em inglês)](../../../../packages/claude-code/README.md) · [Índice](../INDEX.md)
