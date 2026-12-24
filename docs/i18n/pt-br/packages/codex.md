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
| `codex_status` | Informa o estado da sessão, se há um turno ativo e o uso de tokens |
| `codex_cancel` | Cancela uma sessão em execução |

## Autenticação

Entre pela CLI do Codex com a sua conta do ChatGPT ou defina `OPENAI_API_KEY` ou `CODEX_API_KEY`. Se as duas existirem, vale `OPENAI_API_KEY`.

A opção `codex.enabled` aparece nas configurações do plugin, mas o código atual não a consulta. Para remover as ferramentas, desinstale o pacote.

## Limites e avisos

- As ferramentas OMP não respondem a pedidos de aprovação do Codex, e o adaptador não define nenhuma política: vale a configuração do próprio Codex.
- O adaptador desativa a verificação de repositório Git do Codex, então a sessão também roda em diretórios sem controle de versão.
- `codex_status` não traz o texto da resposta. As mensagens do agente saem pelos eventos do adaptador (`events()`), acessíveis no seu código.

Para batch e ferramentas hospedadas da OpenAI, veja [openai](openai.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/codex/)
