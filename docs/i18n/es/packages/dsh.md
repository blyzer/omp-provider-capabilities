# @omp-provider-capabilities/dsh

Usa DeepSeek Harness (DSH) como agente de programación externo desde OMPv1. El adaptador ejecuta `dsh acp` y se comunica con el agente mediante el cliente ACP de [harness](harness.md).

## Herramientas

| Herramienta | Función |
|---|---|
| `dsh_spawn` | Inicia una sesión de DeepSeek Harness (DSH) con la tarea indicada en `task`; `workspacePath` es opcional |
| `dsh_status` | Consulta el estado de la sesión |
| `dsh_cancel` | Cancela una sesión en curso |

## Requisitos

- La CLI de DeepSeek Harness (DSH) instalada y autenticada, con `dsh acp` disponible.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/dsh
```

## Configuración

| Variable | Uso |
|---|---|
| `DSH_PATH` | Ruta del ejecutable, si `dsh` no está en el PATH |

El manifiesto declara el ajuste `dsh.enabled` (activado por defecto), pero la extensión todavía no lo consulta: cambiarlo no desactiva nada. Si no quieres usar el paquete, desinstálalo.

## Limitaciones

- La sesión depende de una conexión stdio activa: si OMP termina, el agente también.
- `dsh_status` devuelve el estado y la duración de la sesión, no el texto de la respuesta. El adaptador no mide los tokens: siempre aparecen como 0.
- Las herramientas no permiten responder a las solicitudes de permiso del agente. Configura los permisos en la propia CLI antes de iniciar una sesión.
- Una sesión solo puede reanudarse desde código, con el método `resume()` del adaptador.

## Otros modos

Para CI/CD o tareas en segundo plano, usa `dsh --profile headless`. Los comandos están en [harness](harness.md). Para usar los modelos de DeepSeek en un bucle de agente propio, consulta [deepseek](deepseek.md).

## Más información

- [README del paquete (en inglés)](../../../../packages/dsh/README.md)
- [Índice en español](../INDEX.md)
