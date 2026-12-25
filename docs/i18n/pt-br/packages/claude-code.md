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
| `claude_code_status` | Informa o estado; quando a sessão termina, inclui a resposta ou o erro |
| `claude_code_cancel` | Cancela uma sessão em execução |

## Pré-requisitos

- `@anthropic-ai/claude-agent-sdk`, dependência peer opcional.
- `ANTHROPIC_API_KEY` definida no ambiente. É obrigatória: estar autenticado na CLI do Claude Code não basta.

Com `claudeCode.enabled` em `false`, as ferramentas do pacote não são registradas. `claudeCode.model` é o modelo usado quando `claude_code_spawn` não recebe `model`. Para desativá-la, use `omp plugin config set @omp-provider-capabilities/claude-code claudeCode.enabled false` ou a tela de configurações de plugins e reinicie o OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {claude-code: {enabled: false}}` em `~/.omp/agent/config.yml`.

## Limites e avisos

- As sessões usam o modo de permissão `acceptEdits`: **edições de arquivos são aceitas sem perguntar**. Indique em `workspacePath` um diretório em que isso seja aceitável.
- As ferramentas OMP não respondem aos outros pedidos de permissão do Claude Code. Configure as permissões no próprio Claude Code.
- Cada sessão tem no máximo 50 turnos.
- `claude_code_status` traz o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar no meio, `output` pode estar incompleto.

Para batch e ferramentas de servidor da Anthropic, veja [anthropic](anthropic.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/claude-code/)
