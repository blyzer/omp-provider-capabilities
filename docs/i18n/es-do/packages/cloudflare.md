# @omp-provider-capabilities/cloudflare

Agrega a OMPv1 el batch asíncrono de Cloudflare Workers AI, que pone las solicitudes en una cola y las procesa en la red de Cloudflare.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/cloudflare
```

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `cloudflare_batch_submit` | Envía un batch (un solo modelo por batch) y devuelve el id del trabajo |
| `cloudflare_batch_job` | Con `action`, lista los trabajos, revisa uno o lee sus resultados |

## Configuración

| Variable | Para qué es |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Token de la API. Obligatorio |
| `CLOUDFLARE_ACCOUNT_ID` | Id de tu cuenta. Obligatorio |

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `batch.enabled` | `true` | Activar el batch asíncrono |

`batch.enabled` controla las herramientas de batch. Para apagarlo, usa `omp plugin config set @omp-provider-capabilities/cloudflare batch.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {cloudflare: {batch.enabled: false}}` en `~/.omp/agent/config.yml`.

## Uso desde código

`CloudflareAgentSDK` ejecuta un bucle de agente de varios turnos con tus propias herramientas. El constructor recibe el id de la cuenta y el token, en ese orden. El modelo por defecto es `@cf/meta/llama-3.3-70b-instruct-fp8-fast`.

```ts
import { CloudflareAgentSDK } from "@omp-provider-capabilities/cloudflare";
```

## Límites y advertencias

- Un batch en cola **no se puede cancelar**: Cloudflare no ofrece esa opción, y `cancel` devuelve un error.
- Cada modelo tiene su propio formato de batch. `gpt-oss` no acepta `maxTokens`, y a Llama 3.3 le llegan los mensajes unidos en un solo prompt.
- Un batch puede tardar hasta 24 horas. Los trabajos, con sus prompts y resultados, se guardan en `.batch-store.json` dentro del directorio de trabajo: no subas ese archivo al repositorio.

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/cloudflare/)
