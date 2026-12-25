# @omp-provider-capabilities/kiro-harness

Usa Kiro como agente de programación externo desde OMPv1. El adaptador ejecuta `kiro-cli acp` y se comunica con el agente mediante el cliente ACP de [harness](harness.md).

## Herramientas

| Herramienta | Función |
|---|---|
| `kiro_spawn` | Inicia una sesión de Kiro con la tarea indicada en `task`; `workspacePath` es opcional |
| `kiro_status` | Consulta el estado; cuando la sesión termina, incluye la respuesta o el error |
| `kiro_cancel` | Cancela una sesión en curso |

## Requisitos

- La CLI de Kiro instalada y autenticada, con `kiro-cli acp` disponible.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/kiro-harness
```

## Configuración

| Variable | Uso |
|---|---|
| `KIRO_PATH` | Ruta del ejecutable, si `kiro-cli` no está en el PATH |

Con `kiro-harness.enabled` en `false` no se registran las herramientas del paquete. Para desactivarlo, usa `omp plugin config set @omp-provider-capabilities/kiro-harness kiro-harness.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {kiro-harness: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Limitaciones

- La sesión depende de una conexión stdio activa: si OMP termina, el agente también.
- `kiro_status` devuelve el estado, la duración y, cuando la sesión termina, la respuesta del agente en `output` o el error en `error`. Si la ejecución falla a medias, `output` puede estar incompleto. Los tokens solo aparecen si el agente los comunica; si no, el valor es 0.
- Las herramientas rechazan automáticamente las solicitudes de permiso del agente, porque nadie puede responderlas, y `kiro_status` las muestra en `declinedPermissions`. Si el agente necesita esos permisos, concédelos antes en la propia CLI.
- Una sesión solo puede reanudarse desde código, con el método `resume()` del adaptador.

## Otros modos

Para CI/CD, Kiro ofrece un modo headless: `kiro-cli chat --no-interactive`.

## Más información

- [README del paquete (en inglés)](../../../../packages/kiro-harness/README.md)
- [Índice en español](../INDEX.md)
