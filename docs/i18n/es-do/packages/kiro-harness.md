# @omp-provider-capabilities/kiro-harness

Pone a Kiro a trabajar como agente externo desde OMPv1. Lo ejecuta con `kiro-cli acp` y se comunica con él por ACP, mediante el cliente que trae [harness](harness.md).

## Instalación

```sh
omp plugin install @omp-provider-capabilities/kiro-harness
```

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `kiro_spawn` | Inicia una sesión con una tarea (`task`) y, si quieres, un directorio de trabajo (`workspacePath`) |
| `kiro_status` | Devuelve el estado y, cuando la sesión termina, la respuesta o el error |
| `kiro_cancel` | Cancela una sesión en curso |

## Requisitos

- La CLI de Kiro instalada y lista para usar: el comando `kiro-cli acp` tiene que funcionar.
- Si `kiro-cli` no está en el PATH, pon su ruta en `KIRO_PATH`.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `kiro-harness.enabled` | `true` | Activar el adaptador de Kiro |

Con `kiro-harness.enabled` en `false` no se registran las herramientas del paquete. Para apagarlo, usa `omp plugin config set @omp-provider-capabilities/kiro-harness kiro-harness.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {kiro-harness: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Límites y advertencias

- El agente depende de una conexión stdio activa: si cierras OMP, también se detiene. Para tareas de fondo o CI/CD, mira las [alternativas a ACP](harness.md#acp-necesita-una-conexión-activa).
- Las herramientas rechazan automáticamente los permisos que pida el agente, porque nadie puede responderlos, y `kiro_status` los lista en `declinedPermissions`. Si el agente los necesita, dáselos antes en la propia CLI.
- `kiro_status` te devuelve la respuesta del agente en `output` cuando termina, o el error en `error`. Si falla a medio camino, `output` puede estar incompleto.
- Los tokens solo salen si el agente los informa; si no, verás 0.

Para CI/CD, Kiro tiene un modo headless: `kiro-cli chat --no-interactive`.

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/kiro-harness/)
