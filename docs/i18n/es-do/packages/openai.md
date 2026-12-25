# @omp-provider-capabilities/openai

Agrega a OMPv1 la API de batch de OpenAI, con 50% de descuento, y las herramientas alojadas de la Responses API.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/openai
```

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `openai_batch_submit` | Envía un batch (un solo modelo por batch) y devuelve el id del trabajo |
| `openai_batch_job` | Con `action`, lista los trabajos, revisa uno, lee sus resultados o lo cancela |
| `openai_server_side_call` | Hace una llamada con herramientas que corren en los servidores de OpenAI |

En `openai_server_side_call`, Code Interpreter viene prendido. Lo demás se activa con parámetros: `fileSearch` (necesita `vectorStoreIds`), `imageGeneration`, `mcpServers`, `shell` y `webSearch`. Para la terminal y la búsqueda web es mejor usar `bash` y `web_search` de OMPv1.

## Configuración

Define `OPENAI_API_KEY` antes de iniciar OMP.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `batch.enabled` | `true` | Activar la API de batch |
| `tools.enabled` | `true` | Activar las herramientas de servidor |

`batch.enabled` controla las herramientas de batch y `tools.enabled` controla las demás. Para apagarlos, usa por ejemplo `omp plugin config set @omp-provider-capabilities/openai batch.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {openai: {batch.enabled: false}}` en `~/.omp/agent/config.yml`.

## Uso desde código

`OpenAIAgentSDK` ejecuta un bucle de agente de varios turnos con tus propias herramientas. El modelo por defecto es `gpt-6.1-sol` y la clave se le pasa al constructor.

```ts
import { OpenAIAgentSDK } from "@omp-provider-capabilities/openai";
```

Siempre llama por HTTP a la Responses API con esa clave. No usa `@openai/agents` ni necesita dependencias opcionales.

## Límites y advertencias

- Las herramientas de los servidores MCP remotos se ejecutan **sin pedir aprobación**. Pon solo servidores de confianza y limita lo que pueden usar con `allowedTools`.
- Un batch puede tardar hasta 24 horas. Los trabajos, con sus prompts y resultados, se guardan en `.batch-store.json` dentro del directorio de trabajo: no subas ese archivo al repositorio.

Para controlar Codex como agente, instala [codex](codex.md).

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/openai/)
