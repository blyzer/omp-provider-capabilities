# @omp-provider-capabilities/mistral-vibe

Usa Mistral Vibe como agente de programación externo desde OMPv1. El adaptador ejecuta `vibe-acp`, el binario ACP del fabricante, y se comunica con él mediante el cliente de [harness](harness.md). Los lotes y las herramientas de la API de Mistral están en [mistral](mistral.md).

## Herramientas

| Herramienta | Función |
|---|---|
| `mistral_vibe_spawn` | Inicia una sesión de Mistral Vibe con la tarea indicada en `task`; `workspacePath` es opcional |
| `mistral_vibe_status` | Consulta el estado; cuando la sesión termina, incluye la respuesta o el error |
| `mistral_vibe_cancel` | Cancela una sesión en curso |

## Requisitos

Instala la CLI de Vibe, que incluye `vibe` y `vibe-acp`:

```sh
curl -LsSf https://mistral.ai/vibe/install.sh | bash
# o bien: uv tool install --python 3.14 mistral-vibe

command -v vibe-acp
```

Luego ejecuta `vibe` una vez para autenticarte, con el navegador o con una clave de API. Vibe guarda su configuración en `~/.vibe/`.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/mistral-vibe
```

## Configuración

| Variable | Uso |
|---|---|
| `MISTRAL_VIBE_ACP_PATH` | Ruta del ejecutable, si `vibe-acp` no está en el PATH |
| `VIBE_ACP_PATH` | Alternativa; se usa si la anterior no está definida |

Con `mistral-vibe.enabled` en `false` no se registran las herramientas del paquete. Para desactivarlo, usa `omp plugin config set @omp-provider-capabilities/mistral-vibe mistral-vibe.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {mistral-vibe: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Limitaciones

- La sesión depende de una conexión stdio activa: si OMP termina, el agente también.
- `mistral_vibe_status` devuelve el estado, la duración y, cuando la sesión termina, la respuesta del agente en `output` o el error en `error`. Si la ejecución falla a medias, `output` puede estar incompleto. Los tokens solo aparecen si el agente los comunica; si no, el valor es 0.
- Las herramientas rechazan automáticamente las solicitudes de permiso del agente, porque nadie puede responderlas, y `mistral_vibe_status` las muestra en `declinedPermissions`. Si el agente necesita esos permisos, concédelos antes en la propia CLI.
- Una sesión solo puede reanudarse desde código, con el método `resume()` del adaptador.

## Documentación del fabricante

- [Usar Vibe en otros IDE](https://docs.mistral.ai/vibe/code/use-vibe-in-other-ides)
- [Configuración de ACP](https://github.com/mistralai/mistral-vibe/blob/main/docs/acp-setup.md)

## Más información

- [README del paquete (en inglés)](../../../../packages/mistral-vibe/README.md)
- [Índice en español](../INDEX.md)
