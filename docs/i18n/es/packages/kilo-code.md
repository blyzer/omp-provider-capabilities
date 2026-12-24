# @omp-provider-capabilities/kilo-code

Usa Kilo Code como agente de programación externo desde OMPv1. El adaptador ejecuta `kilo acp` y se comunica con el agente mediante el cliente ACP de [harness](harness.md).

## Herramientas

| Herramienta | Función |
|---|---|
| `kilo_code_spawn` | Inicia una sesión de Kilo Code con la tarea indicada en `task`; `workspacePath` es opcional |
| `kilo_code_status` | Consulta el estado de la sesión |
| `kilo_code_cancel` | Cancela una sesión en curso |

## Requisitos

- La CLI de Kilo Code instalada y autenticada, con `kilo acp` disponible.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/kilo-code
```

## Configuración

| Variable | Uso |
|---|---|
| `KILO_CODE_PATH` | Ruta del ejecutable, si `kilo` no está en el PATH |

El manifiesto declara el ajuste `kilo-code.enabled` (activado por defecto), pero la extensión todavía no lo consulta: cambiarlo no desactiva nada. Si no quieres usar el paquete, desinstálalo.

## Limitaciones

- La sesión depende de una conexión stdio activa: si OMP termina, el agente también.
- `kilo_code_status` devuelve el estado y la duración de la sesión, no el texto de la respuesta. El adaptador no mide los tokens: siempre aparecen como 0.
- Las herramientas no permiten responder a las solicitudes de permiso del agente. Configura los permisos en la propia CLI antes de iniciar una sesión.
- Una sesión solo puede reanudarse desde código, con el método `resume()` del adaptador.

## Otros modos

Kilo Code también ofrece un modo servidor (`kilo serve`), conexión a un servidor existente (`kilo attach`) y relay remoto (`kilo remote`). Para usar el gateway de Kilo en un bucle de agente propio, consulta [kilo](kilo.md).

## Más información

- [README del paquete (en inglés)](../../../../packages/kilo-code/README.md)
- [Índice en español](../INDEX.md)
