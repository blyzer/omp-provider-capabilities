# @omp-provider-capabilities/qwen

Lotes de Qwen (Alibaba/Dashscope) para OMPv1, mediante su API compatible con OpenAI.

## Herramientas

| Herramienta | Función |
|---|---|
| `qwen_batch_submit` | Envía un lote y devuelve el id del trabajo. Cada lote admite un solo modelo |
| `qwen_batch_job` | Según `action`: `list`, `status`, `results` o `cancel` |

Los lotes tienen un 50% de descuento y admiten un contexto de 256K.

El paquete también exporta `QwenAgentSDK`, un bucle con llamadas a herramientas cuyo modelo por defecto es `qwen3.7-plus`.

## Configuración

| Variable | Uso |
|---|---|
| `DASHSCOPE_API_KEY` | Obligatoria |
| `DASHSCOPE_BATCH_BASE_URL` | Opcional: cambia el endpoint de lotes |

Las claves son regionales. Por defecto se usa el endpoint de Pekín; si tu clave es de Singapur, define:

```sh
export DASHSCOPE_BATCH_BASE_URL=https://dashscope-intl.aliyuncs.com/compatible-mode
```

El manifiesto declara el ajuste `batch.enabled` (activado por defecto), pero la extensión todavía no lo consulta: cambiarlo no desactiva nada. Si no quieres usar el paquete, desinstálalo.

## Limitaciones

- Los trabajos, con sus prompts y resultados, se guardan en `.batch-store.json`, en el directorio de trabajo. No subas ese archivo al control de versiones.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/qwen
```

## Más información

- [README del paquete (en inglés)](../../../../packages/qwen/README.md)
- [Índice en español](../INDEX.md)
