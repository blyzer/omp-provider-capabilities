# @omp-provider-capabilities/claude-code

Permite ao OMPv1 controlar o Claude Code como agente de programação externo, através do `@anthropic-ai/claude-agent-sdk` oficial. Os eventos são convertidos para o formato comum dos harnesses.

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `claude_code_spawn` | Inicia uma sessão do Claude Code. Recebe `task` e, opcionalmente, `workspacePath` e `model` |
| `claude_code_status` | Consulta o estado; quando a sessão termina, inclui a resposta ou o erro |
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

Com `claudeCode.enabled` a `false`, as ferramentas do pacote não são registadas. `claudeCode.model` é o modelo usado quando `claude_code_spawn` não recebe `model`. Para a desativar, use `omp plugin config set @omp-provider-capabilities/claude-code claudeCode.enabled false` ou o ecrã de definições de plugins e reinicie o OMP. Se instalou com `scripts/install.sh`, defina antes `ompProviderCapabilities: {claude-code: {enabled: false}}` em `~/.omp/agent/config.yml`.

## A ter em conta

- As sessões usam o modo de permissões `acceptEdits`: **o Claude Code edita ficheiros sem pedir confirmação**. Indique em `workspacePath` um diretório onde isso seja aceitável.
- Os ficheiros protegidos, como os de `.git/hooks`, não são editados. Tudo o resto que precise de permissão, incluindo a maioria dos comandos de shell, como `npm test`, é recusado porque ninguém pode responder. `claude_code_status` mostra o que foi recusado em `declinedPermissions`. O agente continua sem esse passo, pelo que uma sessão pode terminar como `completed` mesmo que falte algo.
- Para permitir um comando em todos os seus projetos, adicione uma regra em `~/.claude/settings.json`, por exemplo `{"permissions": {"allow": ["Bash(npm test:*)"]}}`. Essa regra não abrange um comando com uma substituição, como `npm test -- $(date)`: para isso é necessária uma regra com o comando exato, `Bash(npm test -- $(date))`.
- Cada sessão tem, no máximo, 50 interações.
- `claude_code_status` devolve o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar a meio, `output` pode estar incompleto.
- Não é possível enviar mais instruções a uma sessão em curso nem retomá-la. Para continuar o trabalho, inicie outra sessão.

[README do pacote (em inglês)](../../../../packages/claude-code/README.md) · [Índice](../INDEX.md)
