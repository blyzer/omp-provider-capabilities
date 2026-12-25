# @omp-provider-capabilities/kimi-code

Pone a Kimi Code a trabajar como agente externo desde OMPv1. Lo ejecuta con `kimi acp` y se comunica con él por ACP, mediante el cliente que trae [harness](harness.md).

## Instalación

```sh
omp plugin install @omp-provider-capabilities/kimi-code
```

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `kimi_code_spawn` | Inicia una sesión con una tarea (`task`) y, si quieres, un directorio de trabajo (`workspacePath`) |
| `kimi_code_status` | Devuelve el estado y, cuando la sesión termina, la respuesta o el error |
| `kimi_code_cancel` | Cancela una sesión en curso |

## Requisitos

- La CLI de Kimi Code instalada y lista para usar: el comando `kimi acp` tiene que funcionar.
- Si `kimi` no está en el PATH, pon su ruta en `KIMI_CODE_PATH`.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `kimi-code.enabled` | `true` | Activar el adaptador de Kimi Code |

Con `kimi-code.enabled` en `false` no se registran las herramientas del paquete. Para apagarlo, usa `omp plugin config set @omp-provider-capabilities/kimi-code kimi-code.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {kimi-code: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Límites y advertencias

- El agente depende de una conexión stdio activa: si cierras OMP, también se detiene. Para tareas de fondo o CI/CD, mira las [alternativas a ACP](harness.md#acp-necesita-una-conexión-activa).
- Las herramientas rechazan automáticamente los permisos que pida el agente, porque nadie puede responderlos, y `kimi_code_status` los lista en `declinedPermissions`. Si el agente los necesita, dáselos antes en la propia CLI.
- `kimi_code_status` te devuelve la respuesta del agente en `output` cuando termina, o el error en `error`. Si falla a medio camino, `output` puede estar incompleto.
- Los tokens solo salen si el agente los informa; si no, verás 0.

Kimi Code también tiene un servidor web con API REST y WebSocket (`kimi web`) y un modo headless (`kimi -p`). Para usar los modelos de Kimi desde tu propio código, mira [kimi](kimi.md).

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/kimi-code/)
