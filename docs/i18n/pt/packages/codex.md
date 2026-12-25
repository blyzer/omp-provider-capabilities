# @omp-provider-capabilities/codex

Permite ao OMPv1 controlar o Codex como agente externo, através do `@openai/codex-sdk` oficial. Não é um segundo fornecedor de chat: para inferência, o OMP já tem os `openai-codex-*` nativos.

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `codex_spawn` | Inicia uma sessão do Codex. Recebe `task` e, opcionalmente, `workspacePath` e `model` |
| `codex_status` | Consulta o estado; quando a sessão termina, inclui a resposta ou o erro |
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

Com `codex.enabled` a `false`, as ferramentas do pacote não são registadas. Para a desativar, use `omp plugin config set @omp-provider-capabilities/codex codex.enabled false` ou o ecrã de definições de plugins e reinicie o OMP. Se instalou com `scripts/install.sh`, defina antes `ompProviderCapabilities: {codex: {enabled: false}}` em `~/.omp/agent/config.yml`.

## A ter em conta

- As ferramentas OMP não respondem a pedidos de aprovação do Codex, e o adaptador não define nenhuma política: aplica-se a configuração do próprio Codex.
- O adaptador desativa a verificação de repositório Git do Codex, por isso a sessão também corre em diretórios sem controlo de versões.
- `codex_status` devolve o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar a meio, `output` pode estar incompleto.

[README do pacote (em inglês)](../../../../packages/codex/README.md) · [Índice](../INDEX.md)
