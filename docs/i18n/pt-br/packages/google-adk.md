# @omp-provider-capabilities/google-adk

Faz perguntas a um modelo Gemini em segundo plano, usando o `@google/adk` (Agent Development Kit) oficial. Não tem relação com o Google Antigravity, que é nativo do OMPv1.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/google-adk
```

O `@google/adk` é instalado junto.

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `google_adk_spawn` | Inicia uma sessão com uma `task` e, opcionalmente, o id de um modelo Gemini em `model` |
| `google_adk_status` | Informa o estado e, quando a sessão termina, a resposta ou o erro |
| `google_adk_cancel` | Cancela uma sessão em execução |

## Configuração

Defina `GOOGLE_GENAI_API_KEY`, `GOOGLE_API_KEY` ou `GEMINI_API_KEY`.

Com `googleAdk.enabled` em `false`, as ferramentas do pacote não são registradas. Para desativá-la, use `omp plugin config set @omp-provider-capabilities/google-adk googleAdk.enabled false` ou a tela de configurações de plugins e reinicie o OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {google-adk: {enabled: false}}` em `~/.omp/agent/config.yml`.

## Limites e avisos

- O `@google/adk` roda em um processo separado, para que outras extensões não interfiram.
- **Somente texto:** o agente não tem ferramentas. Ele não lê arquivos, não altera código e não executa comandos.
- O modelo só vê o texto de `task`, então inclua ali todo o contexto necessário.
- É possível manter várias sessões ao mesmo tempo e cancelar cada uma delas.

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/google-adk/)
