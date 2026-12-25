# @omp-provider-capabilities/grok-build

Usa Grok Build como agente de programación externo desde OMPv1. El adaptador ejecuta `grok agent stdio` y se comunica con el agente mediante el cliente ACP de [harness](harness.md).

## Herramientas

| Herramienta | Función |
|---|---|
| `grok_build_spawn` | Inicia una sesión de Grok Build con la tarea indicada en `task`; `workspacePath` es opcional |
| `grok_build_status` | Consulta el estado; cuando la sesión termina, incluye la respuesta o el error |
| `grok_build_cancel` | Cancela una sesión en curso |

## Requisitos

- La CLI de Grok Build instalada y autenticada, con `grok agent stdio` disponible.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/grok-build
```

## Configuración

| Variable | Uso |
|---|---|
| `GROK_BUILD_PATH` | Ruta del ejecutable, si `grok` no está en el PATH |

Con `grok-build.enabled` en `false` no se registran las herramientas del paquete. Para desactivarlo, usa `omp plugin config set @omp-provider-capabilities/grok-build grok-build.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {grok-build: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Limitaciones

- La sesión depende de una conexión stdio activa: si OMP termina, el agente también.
- `grok_build_status` devuelve el estado, la duración y, cuando la sesión termina, la respuesta del agente en `output` o el error en `error`. Si la ejecución falla a medias, `output` puede estar incompleto. Los tokens solo aparecen si el agente los comunica; si no, el valor es 0.
- Las herramientas rechazan automáticamente las solicitudes de permiso del agente, porque nadie puede responderlas, y `grok_build_status` las muestra en `declinedPermissions`. Si el agente necesita esos permisos, concédelos antes en la propia CLI.
- Una sesión solo puede reanudarse desde código, con el método `resume()` del adaptador.

## Otros modos

Para ejecuciones desvinculadas, Grok Build ofrece un servidor WebSocket (`grok agent serve`), un relay WebSocket y un modo headless (`grok -p`). Los comandos están en [harness](harness.md).

## Más información

- [README del paquete (en inglés)](../../../../packages/grok-build/README.md)
- [Índice en español](../INDEX.md)
