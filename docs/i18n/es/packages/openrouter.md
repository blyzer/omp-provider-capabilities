# @omp-provider-capabilities/openrouter

Lotes y herramientas de servidor de OpenRouter para OMPv1, con acceso a más de 640 modelos.

## Herramientas

| Herramienta | Función |
|---|---|
| `openrouter_batch_submit` | Envía un lote y devuelve el id del trabajo. Cada lote admite un solo modelo |
| `openrouter_batch_job` | Según `action`: `list`, `status`, `results` o `cancel` |
| `openrouter_server_side_call` | Llamada a la Responses API con herramientas de servidor (beta) |

Los lotes suelen tener un 50% de descuento.

En `openrouter_server_side_call` todas las herramientas están desactivadas por defecto:

- **Advisor** y **Subagent** se activan al indicar un modelo en `advisorModel` o `subagentModel`.
- **Fusion**, **Web Fetch**, **Image Generation**, **Shell** y **Web Search** se activan con su propio parámetro. Para las dos últimas, es preferible usar `bash` y `web_search` de OMPv1.

El paquete también exporta `OpenRouterAgentSDK`, un bucle con llamadas a herramientas cuyo modelo por defecto es `anthropic/claude-sonnet-5.6`.

## Configuración

| Variable | Uso |
|---|---|
| `OPENROUTER_API_KEY` | Obligatoria para todas las herramientas |

`batch.enabled` controla las herramientas de batch y `tools.enabled` controla las demás. Para desactivarlos, usa por ejemplo `omp plugin config set @omp-provider-capabilities/openrouter batch.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {openrouter: {batch.enabled: false}}` en `~/.omp/agent/config.yml`.

## Limitaciones

- El modelo debe tener una variante para lotes.
- OpenRouter habilita la cancelación por organización. Si cancelas un lote que no ejecutó OpenAI, pierdes los resultados ya terminados y se cobran igualmente.
- Fusion consulta a varios modelos y cobra por cada uno.
- Los trabajos, con sus prompts y resultados, se guardan en `.batch-store.json`, en el directorio de trabajo. No subas ese archivo al control de versiones.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/openrouter
```

## Más información

- [README del paquete (en inglés)](../../../../packages/openrouter/README.md)
- [Índice en español](../INDEX.md)
