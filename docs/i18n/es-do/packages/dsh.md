# @omp-provider-capabilities/dsh

Pone a DeepSeek Harness (DSH) a trabajar como agente externo desde OMPv1. Lo ejecuta con `dsh acp` y se comunica con él por ACP, mediante el cliente que trae [harness](harness.md).

## Instalación

```sh
omp plugin install @omp-provider-capabilities/dsh
```

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `dsh_spawn` | Inicia una sesión con una tarea (`task`) y, si quieres, un directorio de trabajo (`workspacePath`) |
| `dsh_status` | Devuelve el estado y, cuando la sesión termina, la respuesta o el error |
| `dsh_cancel` | Cancela una sesión en curso |

## Requisitos

- La CLI de DeepSeek Harness (DSH) instalada y lista para usar: el comando `dsh acp` tiene que funcionar.
- Si `dsh` no está en el PATH, pon su ruta en `DSH_PATH`.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `dsh.enabled` | `true` | Activar el adaptador de DeepSeek Harness (DSH) |

Con `dsh.enabled` en `false` no se registran las herramientas del paquete. Para apagarlo, usa `omp plugin config set @omp-provider-capabilities/dsh dsh.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {dsh: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Límites y advertencias

- El agente depende de una conexión stdio activa: si cierras OMP, también se detiene. Para tareas de fondo o CI/CD, mira las [alternativas a ACP](harness.md#acp-necesita-una-conexión-activa).
- Las herramientas rechazan automáticamente los permisos que pida el agente, porque nadie puede responderlos, y `dsh_status` los lista en `declinedPermissions`. Si el agente los necesita, dáselos antes en la propia CLI.
- `dsh_status` te devuelve la respuesta del agente en `output` cuando termina, o el error en `error`. Si falla a medio camino, `output` puede estar incompleto.
- Los tokens solo salen si el agente los informa; si no, verás 0.

DSH también tiene un modo headless: `dsh --profile headless "job" --json`. Para usar los modelos de DeepSeek desde tu propio código, mira [deepseek](deepseek.md).

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/dsh/)
