# @omp-provider-capabilities/together

Lotes de Together AI para OMPv1, con acceso a una amplia variedad de modelos de código abierto.

## Herramientas

| Herramienta | Función |
|---|---|
| `together_batch_submit` | Envía un lote y devuelve el id del trabajo. Cada lote admite un solo modelo |
| `together_batch_job` | Según `action`: `list`, `status`, `results` o `cancel` |

El paquete también exporta `TogetherAgentSDK`, un bucle con llamadas a herramientas cuyo modelo por defecto es `zai-org/GLM-5.3-Flash`.

## Configuración

| Variable | Uso |
|---|---|
| `TOGETHER_API_KEY` | Obligatoria |

`batch.enabled` controla las herramientas de batch. Para desactivarlo, usa `omp plugin config set @omp-provider-capabilities/together batch.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {together: {batch.enabled: false}}` en `~/.omp/agent/config.yml`.

## Limitaciones

- Los modelos de chat no tienen descuento por lotes. La ventaja es que los lotes usan límites de tasa separados.
- Los trabajos, con sus prompts y resultados, se guardan en `.batch-store.json`, en el directorio de trabajo. No subas ese archivo al control de versiones.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/together
```

## Más información

- [README del paquete (en inglés)](../../../../packages/together/README.md)
- [Índice en español](../INDEX.md)
