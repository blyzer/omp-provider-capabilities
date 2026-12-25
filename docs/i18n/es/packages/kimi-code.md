# @omp-provider-capabilities/kimi-code

Usa Kimi Code como agente de programación externo desde OMPv1. El adaptador ejecuta `kimi acp` y se comunica con el agente mediante el cliente ACP de [harness](harness.md).

## Herramientas

| Herramienta | Función |
|---|---|
| `kimi_code_spawn` | Inicia una sesión de Kimi Code con la tarea indicada en `task`; `workspacePath` es opcional |
| `kimi_code_status` | Consulta el estado; cuando la sesión termina, incluye la respuesta o el error |
| `kimi_code_cancel` | Cancela una sesión en curso |

## Requisitos

- La CLI de Kimi Code instalada y autenticada, con `kimi acp` disponible.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/kimi-code
```

## Configuración

| Variable | Uso |
|---|---|
| `KIMI_CODE_PATH` | Ruta del ejecutable, si `kimi` no está en el PATH |

Con `kimi-code.enabled` en `false` no se registran las herramientas del paquete. Para desactivarlo, usa `omp plugin config set @omp-provider-capabilities/kimi-code kimi-code.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {kimi-code: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Limitaciones

- La sesión depende de una conexión stdio activa: si OMP termina, el agente también.
- `kimi_code_status` devuelve el estado, la duración y, cuando la sesión termina, la respuesta del agente en `output` o el error en `error`. Si la ejecución falla a medias, `output` puede estar incompleto. Los tokens solo aparecen si el agente los comunica; si no, el valor es 0.
- Las herramientas rechazan automáticamente las solicitudes de permiso del agente, porque nadie puede responderlas, y `kimi_code_status` las muestra en `declinedPermissions`. Si el agente necesita esos permisos, concédelos antes en la propia CLI.
- Una sesión solo puede reanudarse desde código, con el método `resume()` del adaptador.

## Otros modos

Kimi Code también ofrece un servidor web con API REST y WebSocket (`kimi web`) y un modo headless (`kimi -p`). Para usar los modelos de Kimi en un bucle de agente propio, consulta [kimi](kimi.md).

## Más información

- [README del paquete (en inglés)](../../../../packages/kimi-code/README.md)
- [Índice en español](../INDEX.md)
