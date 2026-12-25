# @omp-provider-capabilities/dsh

Usa DeepSeek Harness (DSH) como agente de programación externo desde OMPv1. El adaptador ejecuta `dsh acp` y se comunica con el agente mediante el cliente ACP de [harness](harness.md).

## Herramientas

| Herramienta | Función |
|---|---|
| `dsh_spawn` | Inicia una sesión de DeepSeek Harness (DSH) con la tarea indicada en `task`; `workspacePath` es opcional |
| `dsh_status` | Consulta el estado; cuando la sesión termina, incluye la respuesta o el error |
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

Con `dsh.enabled` en `false` no se registran las herramientas del paquete. Para desactivarlo, usa `omp plugin config set @omp-provider-capabilities/dsh dsh.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {dsh: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Limitaciones

- La sesión depende de una conexión stdio activa: si OMP termina, el agente también.
- `dsh_status` devuelve el estado, la duración y, cuando la sesión termina, la respuesta del agente en `output` o el error en `error`. Si la ejecución falla a medias, `output` puede estar incompleto. Los tokens solo aparecen si el agente los comunica; si no, el valor es 0.
- Las herramientas rechazan automáticamente las solicitudes de permiso del agente, porque nadie puede responderlas, y `dsh_status` las muestra en `declinedPermissions`. Si el agente necesita esos permisos, concédelos antes en la propia CLI.
- Una sesión solo puede reanudarse desde código, con el método `resume()` del adaptador.

## Otros modos

Para CI/CD o tareas en segundo plano, usa `dsh --profile headless`. Los comandos están en [harness](harness.md). Para usar los modelos de DeepSeek en un bucle de agente propio, consulta [deepseek](deepseek.md).

## Más información

- [README del paquete (en inglés)](../../../../packages/dsh/README.md)
- [Índice en español](../INDEX.md)
