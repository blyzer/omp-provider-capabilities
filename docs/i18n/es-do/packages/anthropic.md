# @omp-provider-capabilities/anthropic

Agrega a OMPv1 la API de batch de Anthropic y sus herramientas de servidor, por HTTP directo. No reemplaza el Watchdog Advisor, el streaming del catálogo ni la caché de prompts del chat: de eso se sigue encargando OMPv1.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/anthropic
```

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `anthropic_batch_submit` | Envía un batch y devuelve el id del trabajo |
| `anthropic_batch_job` | Con `action`, lista los trabajos, revisa uno, lee sus resultados o lo cancela |
| `anthropic_advisor_call` | Llama a un modelo que consulta a otro más capaz a mitad del turno (Advisor Tool, `advisor_20260301`). No es el Watchdog Advisor de OMPv1 |
| `anthropic_tool_search_call` | Le pasas tus `tools` y Claude busca y carga solo las que necesita |
| `anthropic_programmatic_call` | Claude llama a tus `tools` desde código que ejecuta en un contenedor alojado |

Las llamadas devuelven la respuesta tal como llega. La extensión no ejecuta tus herramientas: te toca ejecutarlas y devolver el resultado.

## Configuración

Define `ANTHROPIC_API_KEY` antes de iniciar OMP.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `batch.enabled` | `true` | Activar la API de batch |
| `tools.enabled` | `true` | Activar las herramientas de servidor |

`batch.enabled` controla las herramientas de batch y `tools.enabled` controla las demás. Para apagarlos, usa por ejemplo `omp plugin config set @omp-provider-capabilities/anthropic batch.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {anthropic: {batch.enabled: false}}` en `~/.omp/agent/config.yml`.

## Uso desde código

`AnthropicAgentSDK` ejecuta un bucle de agente con tus herramientas y tu historial por la Messages API. En los demás casos usa `@anthropic-ai/claude-agent-sdk` si lo tienes instalado: es el mismo motor de Claude Code y **trae sus propias herramientas locales**, como Read, Edit y Bash. Si no lo tienes, sigue con la Messages API.

```ts
import { AnthropicAgentSDK } from "@omp-provider-capabilities/anthropic";
```

## Límites y advertencias

- El asesor por defecto es `claude-opus-5-6`, o `claude-fable-5-2` si el modelo que ejecuta es Fable o Mythos 5.1 en adelante. El asesor debe ser por lo menos tan capaz como el ejecutor.
- Opus 5.6 y Fable exigen retención de datos por 30 días. Si tu organización tiene retención cero, pasa `advisorModel: "claude-opus-5-5"`.
- `maxTokens` es 16000 por defecto e incluye el razonamiento. `effort` es opcional.
- Programmatic Tool Calling no funciona con Haiku 4.5.
- Un batch puede tardar hasta 24 horas. Los trabajos, con sus prompts y resultados, se guardan en `.batch-store.json` dentro del directorio de trabajo: no subas ese archivo al repositorio.

Para manejar sesiones de Claude Code, instala [claude-code](claude-code.md).

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/anthropic/)
