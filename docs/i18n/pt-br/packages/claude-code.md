# @omp-provider-capabilities/claude-code

Permite que o OMPv1 controle o Claude Code como agente de programação externo, por meio do `@anthropic-ai/claude-agent-sdk` oficial.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/claude-code
cd ~/.omp/plugins
npm install @anthropic-ai/claude-agent-sdk
```

Execute o `npm install` dentro de `~/.omp/plugins`; em outro diretório, o plugin não encontra o SDK.

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `claude_code_spawn` | Inicia uma sessão do Claude Code. Recebe `task` e, opcionalmente, `workspacePath` e `model` |
| `claude_code_status` | Informa o estado da sessão, se há um turno ativo e a duração (os tokens e o custo aparecem sempre como 0) |
| `claude_code_cancel` | Cancela uma sessão em execução |

## Pré-requisitos

- `@anthropic-ai/claude-agent-sdk`, dependência peer opcional.
- `ANTHROPIC_API_KEY` definida no ambiente. É obrigatória: estar autenticado na CLI do Claude Code não basta.

As opções `claudeCode.enabled` e `claudeCode.model` aparecem nas configurações do plugin, mas o código atual não as consulta.

## Limites e avisos

- As sessões usam o modo de permissão `acceptEdits`: **edições de arquivos são aceitas sem perguntar**. Indique em `workspacePath` um diretório em que isso seja aceitável.
- As ferramentas OMP não respondem aos outros pedidos de permissão do Claude Code. Configure as permissões no próprio Claude Code.
- Cada sessão tem no máximo 50 turnos.
- Por enquanto, `claude_code_spawn` aceita `model`, mas não o repassa ao SDK.
- `claude_code_status` não traz o texto da resposta. As mensagens do agente saem pelos eventos do adaptador (`events()`), acessíveis no seu código.

Para batch e ferramentas de servidor da Anthropic, veja [anthropic](anthropic.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/claude-code/)
