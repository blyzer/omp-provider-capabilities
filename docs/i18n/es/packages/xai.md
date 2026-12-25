# @omp-provider-capabilities/xai

Lotes y herramientas agénticas de xAI para OMPv1.

## Herramientas

| Herramienta | Función |
|---|---|
| `xai_batch_submit` | Envía un lote y devuelve el id del trabajo. |
| `xai_batch_job` | Según `action`: `list`, `status`, `results` o `cancel` |
| `xai_agentic_call` | Llamada a la Responses API con herramientas integradas de xAI |

Los lotes tienen un 20% de descuento en los modelos que xAI incluye en esa oferta.

`xai_agentic_call` activa la ejecución de código por defecto. El resto es opcional: X Search, Collections Search (requiere `collectionIds`), Image Generation, MCP remoto y Web Search. Para buscar en la web, es preferible `web_search` de OMPv1.

El paquete también incluye `xAIAgentSDK`, un bucle con llamadas a herramientas sobre la Responses API cuyo modelo por defecto es `grok-4.6`.

## Configuración

| Variable | Uso |
|---|---|
| `XAI_API_KEY` | Obligatoria para todas las herramientas |

`batch.enabled` controla las herramientas de batch y `tools.enabled` controla las demás. Para desactivarlos, usa por ejemplo `omp plugin config set @omp-provider-capabilities/xai batch.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {xai: {batch.enabled: false}}` en `~/.omp/agent/config.yml`.

## Limitaciones

- **Las herramientas de MCP remoto se ejecutan sin pedir aprobación.** Indica solo servidores de confianza y limita su alcance con `allowedTools`.
- Los trabajos, con sus prompts y resultados, se guardan en `.batch-store.json`, en el directorio de trabajo. No subas ese archivo al control de versiones.
- Para usar Grok Build como agente externo, instala [grok-build](grok-build.md).

## Instalación

```sh
omp plugin install @omp-provider-capabilities/xai
```

## Más información

- [README del paquete (en inglés)](../../../../packages/xai/README.md)
- [Índice en español](../INDEX.md)
