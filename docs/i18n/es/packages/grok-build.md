# @omp-provider-capabilities/grok-build

Usa Grok Build como agente de programación externo desde OMPv1. El adaptador ejecuta `grok agent stdio` y se comunica con el agente mediante el cliente ACP de [harness](harness.md).

## Herramientas

| Herramienta | Función |
|---|---|
| `grok_build_spawn` | Inicia una sesión de Grok Build con la tarea indicada en `task`; `workspacePath` es opcional |
| `grok_build_status` | Consulta el estado de la sesión |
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

El manifiesto declara el ajuste `grok-build.enabled` (activado por defecto), pero la extensión todavía no lo consulta: cambiarlo no desactiva nada. Si no quieres usar el paquete, desinstálalo.

## Limitaciones

- La sesión depende de una conexión stdio activa: si OMP termina, el agente también.
- `grok_build_status` devuelve el estado y la duración de la sesión, no el texto de la respuesta. El adaptador no mide los tokens: siempre aparecen como 0.
- Las herramientas no permiten responder a las solicitudes de permiso del agente. Configura los permisos en la propia CLI antes de iniciar una sesión.
- Una sesión solo puede reanudarse desde código, con el método `resume()` del adaptador.

## Otros modos

Para ejecuciones desvinculadas, Grok Build ofrece un servidor WebSocket (`grok agent serve`), un relay WebSocket y un modo headless (`grok -p`). Los comandos están en [harness](harness.md).

## Más información

- [README del paquete (en inglés)](../../../../packages/grok-build/README.md)
- [Índice en español](../INDEX.md)
