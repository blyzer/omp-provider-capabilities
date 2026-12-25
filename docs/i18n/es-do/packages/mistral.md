# @omp-provider-capabilities/mistral

Agrega a OMPv1 la API de batch de Mistral, con 50% de descuento, y las herramientas integradas de su Conversations API.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/mistral
```

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `mistral_batch_submit` | Envía un batch (un solo modelo por batch) y devuelve el id del trabajo |
| `mistral_batch_job` | Con `action`, lista los trabajos, revisa uno, lee sus resultados o lo cancela |
| `mistral_agent_call` | Hace una llamada a la Conversations API con herramientas integradas |

En `mistral_agent_call`, el intérprete de código viene prendido. Lo demás se activa con parámetros: `imageGen`, `libraryIds` (bibliotecas de documentos), `connectorIds` (conectores de Mistral Studio) y `webSearch`. Para buscar en la web es mejor usar `web_search` de OMPv1. Estas llamadas no quedan guardadas en Mistral.

## Configuración

Define `MISTRAL_API_KEY` antes de iniciar OMP.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `batch.enabled` | `true` | Activar la API de batch |
| `tools.enabled` | `true` | Activar la Agents API |

`batch.enabled` controla las herramientas de batch y `tools.enabled` controla las demás. Para apagarlos, usa por ejemplo `omp plugin config set @omp-provider-capabilities/mistral batch.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {mistral: {batch.enabled: false}}` en `~/.omp/agent/config.yml`.

## Uso desde código

`MistralAgentSDK` ejecuta un bucle de agente de varios turnos con tus propias herramientas. El modelo por defecto es `mistral-large-latest` y la clave se le pasa al constructor.

```ts
import { MistralAgentSDK } from "@omp-provider-capabilities/mistral";
```

Trabaja sobre Chat Completions, así que no usa las herramientas alojadas.

## Límites y advertencias

- Los conectores reemplazan la opción `mcp` de antes.
- Un batch puede tardar hasta 24 horas. Los trabajos, con sus prompts y resultados, se guardan en `.batch-store.json` dentro del directorio de trabajo: no subas ese archivo al repositorio.

Para controlar Vibe, el agente de programación de Mistral, instala [mistral-vibe](mistral-vibe.md).

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/mistral/)
