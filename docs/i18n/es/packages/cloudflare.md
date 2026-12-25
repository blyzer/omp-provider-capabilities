# @omp-provider-capabilities/cloudflare

Lotes asíncronos de Cloudflare Workers AI para OMPv1, basados en colas.

## Herramientas

| Herramienta | Función |
|---|---|
| `cloudflare_batch_submit` | Envía un lote y devuelve el id del trabajo. Cada lote admite un solo modelo |
| `cloudflare_batch_job` | Según `action`: `list`, `status` o `results` |

El paquete también exporta `CloudflareAgentSDK`, un bucle con llamadas a herramientas cuyo modelo por defecto es `@cf/meta/llama-3.3-70b-instruct-fp8-fast`.

## Configuración

| Variable | Uso |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Obligatoria |
| `CLOUDFLARE_ACCOUNT_ID` | Obligatoria |

`batch.enabled` controla las herramientas de batch. Para desactivarlo, usa `omp plugin config set @omp-provider-capabilities/cloudflare batch.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {cloudflare: {batch.enabled: false}}` en `~/.omp/agent/config.yml`.

## Limitaciones

- Cloudflare no permite cancelar un lote que ya está en la cola.
- La entrada sigue el esquema de lotes de cada modelo: `gpt-oss` no acepta `maxTokens` y Llama 3.3 recibe los mensajes unidos en un solo prompt.
- Los trabajos, con sus prompts y resultados, se guardan en `.batch-store.json`, en el directorio de trabajo. No subas ese archivo al control de versiones.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/cloudflare
```

## Más información

- [README del paquete (en inglés)](../../../../packages/cloudflare/README.md)
- [Índice en español](../INDEX.md)
