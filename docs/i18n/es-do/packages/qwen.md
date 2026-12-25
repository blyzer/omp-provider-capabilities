# @omp-provider-capabilities/qwen

Agrega a OMPv1 la API de batch de Qwen (Alibaba Dashscope), compatible con la de OpenAI y con 50% de descuento.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/qwen
```

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `qwen_batch_submit` | Envía un batch (un solo modelo por batch) y devuelve el id del trabajo |
| `qwen_batch_job` | Con `action`, lista los trabajos, revisa uno, lee sus resultados o lo cancela |

## Configuración

| Variable | Para qué es |
|---|---|
| `DASHSCOPE_API_KEY` | Clave de Dashscope. Obligatoria |
| `DASHSCOPE_BATCH_BASE_URL` | Endpoint para batch. Si no la defines, se usa el de Beijing |

Si tu clave es de Singapur, configura el endpoint internacional:

```sh
export DASHSCOPE_BATCH_BASE_URL=https://dashscope-intl.aliyuncs.com/compatible-mode
```

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `batch.enabled` | `true` | Activar la API de batch |

`batch.enabled` controla las herramientas de batch. Para apagarlo, usa `omp plugin config set @omp-provider-capabilities/qwen batch.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {qwen: {batch.enabled: false}}` en `~/.omp/agent/config.yml`.

## Uso desde código

`QwenAgentSDK` ejecuta un bucle de agente de varios turnos con tus propias herramientas. El modelo por defecto es `qwen3.7-plus` y la clave se le pasa al constructor.

```ts
import { QwenAgentSDK } from "@omp-provider-capabilities/qwen";
```

## Límites y advertencias

- `DASHSCOPE_BATCH_BASE_URL` solo cambia el batch. `QwenAgentSDK` siempre usa el endpoint de Beijing.
- El contexto para batch llega a 256K.
- Un batch puede tardar hasta 24 horas. Los trabajos, con sus prompts y resultados, se guardan en `.batch-store.json` dentro del directorio de trabajo: no subas ese archivo al repositorio.

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/qwen/)
