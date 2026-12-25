# @omp-provider-capabilities/openrouter

Agrega a OMPv1 la API de batch de OpenRouter, que normalmente sale a mitad de precio, y sus herramientas de servidor. Con una sola cuenta llegas a más de 640 modelos.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/openrouter
```

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `openrouter_batch_submit` | Envía un batch (un solo modelo por batch) y devuelve el id del trabajo |
| `openrouter_batch_job` | Con `action`, lista los trabajos, revisa uno, lee sus resultados o lo cancela |
| `openrouter_server_side_call` | Hace una llamada con las herramientas de servidor de OpenRouter (beta, por la Responses API) |

Ninguna herramienta de servidor viene prendida. Se activan con parámetros: `advisorModel`, `subagentModel`, `fusion`, `webFetch`, `imageGeneration`, `shell` y `webSearch`. Para la terminal y la búsqueda web es mejor usar `bash` y `web_search` de OMPv1.

## Configuración

Define `OPENROUTER_API_KEY` antes de iniciar OMP.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `batch.enabled` | `true` | Activar la API de batch |
| `tools.enabled` | `true` | Activar las herramientas de servidor |

`batch.enabled` controla las herramientas de batch y `tools.enabled` controla las demás. Para apagarlos, usa por ejemplo `omp plugin config set @omp-provider-capabilities/openrouter batch.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {openrouter: {batch.enabled: false}}` en `~/.omp/agent/config.yml`.

## Uso desde código

`OpenRouterAgentSDK` ejecuta un bucle de agente de varios turnos con tus propias herramientas. El modelo por defecto es `anthropic/claude-sonnet-5.6` y la clave se le pasa al constructor.

```ts
import { OpenRouterAgentSDK } from "@omp-provider-capabilities/openrouter";
```

## Límites y advertencias

- El modelo tiene que tener una variante de batch.
- OpenRouter habilita la cancelación por organización. Si cancelas un batch que no ejecutó OpenAI, pierdes los resultados que ya estaban listos y **te los cobran igual**.
- `fusion` consulta a varios modelos y te cobra cada uno.
- Un batch puede tardar hasta 24 horas. Los trabajos, con sus prompts y resultados, se guardan en `.batch-store.json` dentro del directorio de trabajo: no subas ese archivo al repositorio.

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/openrouter/)
