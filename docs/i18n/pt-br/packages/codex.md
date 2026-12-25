# @omp-provider-capabilities/codex

Permite que o OMPv1 controle o Codex, da OpenAI, como agente de programação externo, por meio do `@openai/codex-sdk` oficial. Não é um provedor de chat: para inferência, use os modelos `openai-codex-*` nativos do OMPv1.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/codex
cd ~/.omp/plugins
npm install @openai/codex-sdk
```

Execute o `npm install` dentro de `~/.omp/plugins`; em outro diretório, o plugin não encontra o SDK.

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `codex_spawn` | Inicia uma sessão do Codex. Recebe `task` e, opcionalmente, `workspacePath` e `model` |
| `codex_status` | Informa o estado; quando a sessão termina, inclui a resposta ou o erro |
| `codex_cancel` | Cancela uma sessão em execução |

## Autenticação

Entre pela CLI do Codex com a sua conta do ChatGPT ou defina `OPENAI_API_KEY` ou `CODEX_API_KEY`. Se as duas existirem, vale `OPENAI_API_KEY`.

Com `codex.enabled` em `false`, as ferramentas do pacote não são registradas. Para desativá-la, use `omp plugin config set @omp-provider-capabilities/codex codex.enabled false` ou a tela de configurações de plugins e reinicie o OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {codex: {enabled: false}}` em `~/.omp/agent/config.yml`.

## Limites e avisos

- As ferramentas OMP não respondem a pedidos de aprovação do Codex, e o adaptador não define nenhuma política: vale a configuração do próprio Codex.
- O adaptador desativa a verificação de repositório Git do Codex, então a sessão também roda em diretórios sem controle de versão.
- `codex_status` traz o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar no meio, `output` pode estar incompleto.

Para batch e ferramentas hospedadas da OpenAI, veja [openai](openai.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/codex/)
