# @omp-provider-capabilities/kimi-code

Usa Kimi Code como agente de programación externo desde OMPv1. El adaptador ejecuta `kimi acp` y se comunica con el agente mediante el cliente ACP de [harness](harness.md).

## Herramientas

| Herramienta | Función |
|---|---|
| `kimi_code_spawn` | Inicia una sesión de Kimi Code con la tarea indicada en `task`; `workspacePath` es opcional |
| `kimi_code_status` | Consulta el estado de la sesión |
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

El manifiesto declara el ajuste `kimi-code.enabled` (activado por defecto), pero la extensión todavía no lo consulta: cambiarlo no desactiva nada. Si no quieres usar el paquete, desinstálalo.

## Limitaciones

- La sesión depende de una conexión stdio activa: si OMP termina, el agente también.
- `kimi_code_status` devuelve el estado y la duración de la sesión, no el texto de la respuesta. El adaptador no mide los tokens: siempre aparecen como 0.
- Las herramientas no permiten responder a las solicitudes de permiso del agente. Configura los permisos en la propia CLI antes de iniciar una sesión.
- Una sesión solo puede reanudarse desde código, con el método `resume()` del adaptador.

## Otros modos

Kimi Code también ofrece un servidor web con API REST y WebSocket (`kimi web`) y un modo headless (`kimi -p`). Para usar los modelos de Kimi en un bucle de agente propio, consulta [kimi](kimi.md).

## Más información

- [README del paquete (en inglés)](../../../../packages/kimi-code/README.md)
- [Índice en español](../INDEX.md)
