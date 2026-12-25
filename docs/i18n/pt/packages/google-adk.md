# @omp-provider-capabilities/google-adk

Consulta um modelo Gemini em segundo plano através do Agent Development Kit oficial da Google (`@google/adk`). Pode ter várias sessões em simultâneo.

Não é o Antigravity, que o OMPv1 suporta de forma nativa.

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `google_adk_spawn` | Inicia uma sessão com uma `task` e, opcionalmente, o id de um modelo Gemini em `model` |
| `google_adk_status` | Indica o estado e, quando a sessão termina, a resposta ou o erro |
| `google_adk_cancel` | Cancela uma sessão em curso |

## Instalação

```sh
omp plugin install @omp-provider-capabilities/google-adk
```

O `@google/adk` é instalado em conjunto. Defina `GOOGLE_GENAI_API_KEY`, `GOOGLE_API_KEY` ou `GEMINI_API_KEY`.

Com `googleAdk.enabled` a `false`, as ferramentas do pacote não são registadas. Para a desativar, use `omp plugin config set @omp-provider-capabilities/google-adk googleAdk.enabled false` ou o ecrã de definições de plugins e reinicie o OMP. Se instalou com `scripts/install.sh`, defina antes `ompProviderCapabilities: {google-adk: {enabled: false}}` em `~/.omp/agent/config.yml`.

## A ter em conta

O `@google/adk` corre num processo separado, para que as outras extensões não interfiram.

O agente trabalha **só com texto** e não tem ferramentas: não lê ficheiros, não altera código nem executa comandos. Inclua na `task` tudo o que o modelo precisa de saber.

[README do pacote (em inglês)](../../../../packages/google-adk/README.md) · [Índice](../INDEX.md)
