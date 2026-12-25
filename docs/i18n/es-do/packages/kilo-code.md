# @omp-provider-capabilities/kilo-code

Pone a Kilo Code a trabajar como agente externo desde OMPv1. Lo ejecuta con `kilo acp` y se comunica con él por ACP, mediante el cliente que trae [harness](harness.md).

## Instalación

```sh
omp plugin install @omp-provider-capabilities/kilo-code
```

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `kilo_code_spawn` | Inicia una sesión con una tarea (`task`) y, si quieres, un directorio de trabajo (`workspacePath`) |
| `kilo_code_status` | Devuelve el estado y, cuando la sesión termina, la respuesta o el error |
| `kilo_code_cancel` | Cancela una sesión en curso |

## Requisitos

- La CLI de Kilo Code instalada y lista para usar: el comando `kilo acp` tiene que funcionar.
- Si `kilo` no está en el PATH, pon su ruta en `KILO_CODE_PATH`.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `kilo-code.enabled` | `true` | Activar el adaptador de Kilo Code |

Con `kilo-code.enabled` en `false` no se registran las herramientas del paquete. Para apagarlo, usa `omp plugin config set @omp-provider-capabilities/kilo-code kilo-code.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {kilo-code: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Límites y advertencias

- El agente depende de una conexión stdio activa: si cierras OMP, también se detiene. Para tareas de fondo o CI/CD, mira las [alternativas a ACP](harness.md#acp-necesita-una-conexión-activa).
- Las herramientas rechazan automáticamente los permisos que pida el agente, porque nadie puede responderlos, y `kilo_code_status` los lista en `declinedPermissions`. Si el agente los necesita, dáselos antes en la propia CLI.
- `kilo_code_status` te devuelve la respuesta del agente en `output` cuando termina, o el error en `error`. Si falla a medio camino, `output` puede estar incompleto.
- Los tokens solo salen si el agente los informa; si no, verás 0.

Kilo Code también tiene modo servidor (`kilo serve`), conexión a un servidor en marcha (`kilo attach`) y relay remoto (`kilo remote`). Para usar el gateway de Kilo desde tu propio código, mira [kilo](kilo.md).

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/kilo-code/)
