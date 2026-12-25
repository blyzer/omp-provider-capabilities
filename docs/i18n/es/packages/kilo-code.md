# @omp-provider-capabilities/kilo-code

Usa Kilo Code como agente de programación externo desde OMPv1. El adaptador ejecuta `kilo acp` y se comunica con el agente mediante el cliente ACP de [harness](harness.md).

## Herramientas

| Herramienta | Función |
|---|---|
| `kilo_code_spawn` | Inicia una sesión de Kilo Code con la tarea indicada en `task`; `workspacePath` es opcional |
| `kilo_code_status` | Consulta el estado; cuando la sesión termina, incluye la respuesta o el error |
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

Con `kilo-code.enabled` en `false` no se registran las herramientas del paquete. Para desactivarlo, usa `omp plugin config set @omp-provider-capabilities/kilo-code kilo-code.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {kilo-code: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Limitaciones

- La sesión depende de una conexión stdio activa: si OMP termina, el agente también.
- `kilo_code_status` devuelve el estado, la duración y, cuando la sesión termina, la respuesta del agente en `output` o el error en `error`. Si la ejecución falla a medias, `output` puede estar incompleto. Los tokens solo aparecen si el agente los comunica; si no, el valor es 0.
- Las herramientas rechazan automáticamente las solicitudes de permiso del agente, porque nadie puede responderlas, y `kilo_code_status` las muestra en `declinedPermissions`. Si el agente necesita esos permisos, concédelos antes en la propia CLI.
- Una sesión solo puede reanudarse desde código, con el método `resume()` del adaptador.

## Otros modos

Kilo Code también ofrece un modo servidor (`kilo serve`), conexión a un servidor existente (`kilo attach`) y relay remoto (`kilo remote`). Para usar el gateway de Kilo en un bucle de agente propio, consulta [kilo](kilo.md).

## Más información

- [README del paquete (en inglés)](../../../../packages/kilo-code/README.md)
- [Índice en español](../INDEX.md)
