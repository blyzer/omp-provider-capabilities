# @omp-provider-capabilities/mistral

Lotes y herramientas integradas de Mistral para OMPv1.

## Herramientas

| Herramienta | Función |
|---|---|
| `mistral_batch_submit` | Envía un lote y devuelve el id del trabajo. Cada lote admite un solo modelo |
| `mistral_batch_job` | Según `action`: `list`, `status`, `results` o `cancel` |
| `mistral_agent_call` | Llamada a la Conversations API con herramientas integradas |

Los lotes tienen un 50% de descuento.

`mistral_agent_call` activa Code Interpreter por defecto. El resto es opcional: Image Generation, Document Library (`libraryIds`), Connectors (`connectorIds`) y Web Search. Para buscar en la web, es preferible `web_search` de OMPv1. Las llamadas no se almacenan en Mistral. Los conectores reemplazan la antigua opción `mcp`.

El paquete también incluye `MistralAgentSDK`, un bucle con llamadas a herramientas sobre Chat Completions cuyo modelo por defecto es `mistral-large-latest`.

## Configuración

| Variable | Uso |
|---|---|
| `MISTRAL_API_KEY` | Obligatoria para todas las herramientas |

`batch.enabled` controla las herramientas de batch y `tools.enabled` controla las demás. Para desactivarlos, usa por ejemplo `omp plugin config set @omp-provider-capabilities/mistral batch.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {mistral: {batch.enabled: false}}` en `~/.omp/agent/config.yml`.

## Limitaciones

- Los trabajos, con sus prompts y resultados, se guardan en `.batch-store.json`, en el directorio de trabajo. No subas ese archivo al control de versiones.
- Para usar el agente de programación Vibe, instala [mistral-vibe](mistral-vibe.md).

## Instalación

```sh
omp plugin install @omp-provider-capabilities/mistral
```

## Más información

- [README del paquete (en inglés)](../../../../packages/mistral/README.md)
- [Índice en español](../INDEX.md)
