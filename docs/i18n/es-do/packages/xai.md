# @omp-provider-capabilities/xai

Agrega a OMPv1 la API de batch de xAI, con 20% de descuento en los modelos que xAI indica, y sus herramientas agénticas.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/xai
```

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `xai_batch_submit` | Envía un batch y devuelve el id del trabajo |
| `xai_batch_job` | Con `action`, lista los trabajos, revisa uno, lee sus resultados o lo cancela |
| `xai_agentic_call` | Hace una llamada con las herramientas integradas de xAI |

En `xai_agentic_call`, la ejecución de código viene prendida. Lo demás se activa con parámetros: `xSearch`, `collectionsSearch` (necesita `collectionIds`), `imageGeneration`, `mcpServers` y `webSearch`. Para buscar en la web es mejor usar `web_search` de OMPv1.

## Configuración

Define `XAI_API_KEY` antes de iniciar OMP.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `batch.enabled` | `true` | Activar la API de batch |
| `tools.enabled` | `true` | Activar las herramientas agénticas |

`batch.enabled` controla las herramientas de batch y `tools.enabled` controla las demás. Para apagarlos, usa por ejemplo `omp plugin config set @omp-provider-capabilities/xai batch.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {xai: {batch.enabled: false}}` en `~/.omp/agent/config.yml`.

## Uso desde código

`xAIAgentSDK` ejecuta un bucle de agente de varios turnos con tus propias herramientas. El modelo por defecto es `grok-4.6` y la clave se le pasa al constructor.

```ts
import { xAIAgentSDK } from "@omp-provider-capabilities/xai";
```

Trabaja sobre la Responses API.

## Límites y advertencias

- Las herramientas de los servidores MCP remotos se ejecutan **sin pedir aprobación**. Pon solo servidores de confianza.
- Un batch puede tardar hasta 24 horas. Los trabajos, con sus prompts y resultados, se guardan en `.batch-store.json` dentro del directorio de trabajo: no subas ese archivo al repositorio.

Para controlar Grok Build como agente, instala [grok-build](grok-build.md).

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/xai/)
