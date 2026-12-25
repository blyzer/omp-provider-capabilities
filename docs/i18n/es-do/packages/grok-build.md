# @omp-provider-capabilities/grok-build

Pone a Grok Build a trabajar como agente externo desde OMPv1. Lo ejecuta con `grok agent stdio` y se comunica con él por ACP, mediante el cliente que trae [harness](harness.md).

## Instalación

```sh
omp plugin install @omp-provider-capabilities/grok-build
```

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `grok_build_spawn` | Inicia una sesión con una tarea (`task`) y, si quieres, un directorio de trabajo (`workspacePath`) |
| `grok_build_status` | Devuelve el estado y, cuando la sesión termina, la respuesta o el error |
| `grok_build_cancel` | Cancela una sesión en curso |

## Requisitos

- La CLI de Grok Build instalada y lista para usar: el comando `grok agent stdio` tiene que funcionar.
- Si `grok` no está en el PATH, pon su ruta en `GROK_BUILD_PATH`.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `grok-build.enabled` | `true` | Activar el adaptador de Grok Build |

Con `grok-build.enabled` en `false` no se registran las herramientas del paquete. Para apagarlo, usa `omp plugin config set @omp-provider-capabilities/grok-build grok-build.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {grok-build: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Límites y advertencias

- El agente depende de una conexión stdio activa: si cierras OMP, también se detiene. Para tareas de fondo o CI/CD, mira las [alternativas a ACP](harness.md#acp-necesita-una-conexión-activa).
- Las herramientas rechazan automáticamente los permisos que pida el agente, porque nadie puede responderlos, y `grok_build_status` los lista en `declinedPermissions`. Si el agente los necesita, dáselos antes en la propia CLI.
- `grok_build_status` te devuelve la respuesta del agente en `output` cuando termina, o el error en `error`. Si falla a medio camino, `output` puede estar incompleto.
- Los tokens solo salen si el agente los informa; si no, verás 0.

Grok Build también tiene un servidor WebSocket (`grok agent serve`) y un modo relay para ejecuciones desacopladas. Para el batch y las herramientas agénticas de xAI, mira [xai](xai.md).

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/grok-build/)
