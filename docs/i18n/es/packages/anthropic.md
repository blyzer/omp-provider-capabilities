# @omp-provider-capabilities/anthropic

Lotes y herramientas de servidor de Anthropic para OMPv1, mediante llamadas HTTP directas. No sustituye al Watchdog Advisor, al streaming del catálogo ni a la caché de prompts del chat, que son nativos de OMPv1.

## Herramientas

| Herramienta | Función |
|---|---|
| `anthropic_batch_submit` | Envía un lote y devuelve el id del trabajo. |
| `anthropic_batch_job` | Según `action`: `list`, `status`, `results` o `cancel` |
| `anthropic_advisor_call` | Advisor Tool (`advisor_20260301`): el modelo ejecutor consulta a un modelo asesor durante el turno. No es el Watchdog Advisor |
| `anthropic_tool_search_call` | Tool Search: pasa tus herramientas en `tools` y se envían con carga diferida |
| `anthropic_programmatic_call` | Programmatic Tool Calling: Claude llama a tus herramientas desde la ejecución de código |

Las llamadas devuelven la respuesta sin procesar. La extensión no ejecuta tus herramientas: debes ejecutarlas y enviar el resultado.

El paquete también incluye `AnthropicAgentSDK`, un bucle de agente. Con herramientas propias o historial usa la Messages API. En los demás casos usa `@anthropic-ai/claude-agent-sdk` si está instalado: es el entorno de Claude Code y **trae sus propias herramientas locales**, como Read, Edit y Bash. Si no está instalado, también usa la Messages API.

## Configuración

| Variable | Uso |
|---|---|
| `ANTHROPIC_API_KEY` | Obligatoria para todas las herramientas |

Valores por defecto: `claude-opus-5-6` como asesor y como modelo del agente (`claude-fable-5-2` como asesor si el ejecutor es Fable o Mythos 5.1 o posterior) y `maxTokens` de 16000. El parámetro opcional `effort` corresponde a `output_config.effort`.

`batch.enabled` controla las herramientas de batch y `tools.enabled` controla las demás. Para desactivarlos, usa por ejemplo `omp plugin config set @omp-provider-capabilities/anthropic batch.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {anthropic: {batch.enabled: false}}` en `~/.omp/agent/config.yml`.

## Limitaciones

- Opus 5.6 y Fable exigen una retención de datos de 30 días. Si tu organización usa retención cero, indica `advisorModel: "claude-opus-5-5"`.
- Los trabajos, con sus prompts y resultados, se guardan en `.batch-store.json`, en el directorio de trabajo. No subas ese archivo al control de versiones.
- Para sesiones de Claude Code, usa [claude-code](claude-code.md).

## Instalación

```sh
omp plugin install @omp-provider-capabilities/anthropic
```

## Más información

- [README del paquete (en inglés)](../../../../packages/anthropic/README.md)
- [Índice en español](../INDEX.md)
