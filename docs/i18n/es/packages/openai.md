# @omp-provider-capabilities/openai

Lotes y herramientas alojadas de OpenAI para OMPv1.

## Herramientas

| Herramienta | Función |
|---|---|
| `openai_batch_submit` | Envía un lote y devuelve el id del trabajo. Cada lote admite un solo modelo |
| `openai_batch_job` | Según `action`: `list`, `status`, `results` o `cancel` |
| `openai_server_side_call` | Llamada a la Responses API con herramientas alojadas por OpenAI |

Los lotes tienen un 50% de descuento.

`openai_server_side_call` activa Code Interpreter por defecto. El resto es opcional: File Search (requiere `vectorStoreIds`), Image Generation, MCP remoto, Shell y Web Search. Para los dos últimos, es preferible usar `bash` y `web_search` de OMPv1.

El paquete también incluye `OpenAIAgentSDK`, un bucle con llamadas a herramientas sobre la Responses API cuyo modelo por defecto es `gpt-6.1-sol`. Siempre llama a la API HTTP de OpenAI con la clave que recibe el constructor: no usa `@openai/agents` ni necesita dependencias opcionales.

## Configuración

| Variable | Uso |
|---|---|
| `OPENAI_API_KEY` | Obligatoria para todas las herramientas |

`batch.enabled` controla las herramientas de batch y `tools.enabled` controla las demás. Para desactivarlos, usa por ejemplo `omp plugin config set @omp-provider-capabilities/openai batch.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {openai: {batch.enabled: false}}` en `~/.omp/agent/config.yml`.

## Limitaciones

- **Las herramientas de MCP remoto se ejecutan sin pedir aprobación.** Indica solo servidores de confianza y limita su alcance con `allowedTools`.
- Los trabajos, con sus prompts y resultados, se guardan en `.batch-store.json`, en el directorio de trabajo. No subas ese archivo al control de versiones.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/openai
```

## Más información

- [README del paquete (en inglés)](../../../../packages/openai/README.md)
- [Índice en español](../INDEX.md)
