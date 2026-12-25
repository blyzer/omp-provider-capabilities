# @omp-provider-capabilities/together

Agrega a OMPv1 la API de batch de Together AI, para procesar muchas solicitudes con modelos de código abierto.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/together
```

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `together_batch_submit` | Envía un batch (un solo modelo por batch) y devuelve el id del trabajo |
| `together_batch_job` | Con `action`, lista los trabajos, revisa uno, lee sus resultados o lo cancela |

## Configuración

Define `TOGETHER_API_KEY` antes de iniciar OMP.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `batch.enabled` | `true` | Activar la API de batch |

`batch.enabled` controla las herramientas de batch. Para apagarlo, usa `omp plugin config set @omp-provider-capabilities/together batch.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {together: {batch.enabled: false}}` en `~/.omp/agent/config.yml`.

## Uso desde código

`TogetherAgentSDK` ejecuta un bucle de agente de varios turnos con tus propias herramientas. El modelo por defecto es `zai-org/GLM-5.3-Flash` y la clave se le pasa al constructor.

```ts
import { TogetherAgentSDK } from "@omp-provider-capabilities/together";
```

## Límites y advertencias

- Los modelos de chat **no tienen descuento** por batch. La ventaja es que el batch lleva sus propios límites de uso, aparte de los normales.
- Un batch puede tardar hasta 24 horas. Los trabajos, con sus prompts y resultados, se guardan en `.batch-store.json` dentro del directorio de trabajo: no subas ese archivo al repositorio.

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/together/)
