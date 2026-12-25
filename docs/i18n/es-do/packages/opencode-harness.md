# @omp-provider-capabilities/opencode-harness

Pone a OpenCode a trabajar como agente externo desde OMPv1, con el `@opencode/sdk` oficial.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/opencode-harness
cd ~/.omp/plugins
npm install @opencode/sdk
```

El SDK tiene que quedar dentro de `~/.omp/plugins`; si lo instalas en otro directorio, el plugin no lo encuentra.

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `opencode_spawn` | Inicia una sesión con una tarea (`task`) y, si quieres, un directorio de trabajo (`workspacePath`) y un modelo (`model`) |
| `opencode_status` | Devuelve el estado y, cuando la sesión termina, la respuesta o el error |
| `opencode_cancel` | Cancela una sesión en curso |

## Requisitos

- El SDK `@opencode/sdk`, que es una dependencia peer opcional. Se instala aparte, con los comandos de arriba.
- La CLI de OpenCode instalada y con la sesión iniciada.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `opencodeHarness.enabled` | `true` | Activar el adaptador de OpenCode |

Con `opencodeHarness.enabled` en `false` no se registran las herramientas del paquete. Para apagarlo, usa `omp plugin config set @omp-provider-capabilities/opencode-harness opencodeHarness.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {opencode-harness: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Límites y advertencias

- Pasa el modelo en `model` como `proveedor/modelo`, con los identificadores de OpenCode. Si no lo pasas, se usa el de la configuración de OpenCode.
- `usage` suma los tokens de todas las llamadas al modelo, también las de los subagentes, y en `requests` los pasos de los agentes. También suma el costo en dólares que estima OpenCode. `inputTokens` no incluye los tokens en caché.
- Si la configuración de OpenCode hace que el agente pida permiso, **las herramientas lo rechazan**, porque nadie puede contestar, y `opencode_status` muestra la solicitud en `declinedPermissions`. El agente sigue sin ese permiso. Para permitir algo, ponlo en `allow` en la configuración de OpenCode. Las preguntas al usuario también se descartan.
- Desde código, `createOpenCodeAdapter()` espera tu respuesta: lee `status().pendingApprovals` y contesta con `approve()`, o pasa `permissions: "decline"` o `"approve"`. Aprobar vale solo para esa solicitud; rechazar una rechaza también las demás del mismo paso.
- La sesión dura hasta que terminen también sus subagentes y los comandos en segundo plano. Si solo quedan comandos, espera hasta 10 minutos, porque un servidor nunca termina; después OpenCode los detiene. Desde código se cambia con `shellWaitMs`.
- `opencode_status` te devuelve la respuesta del agente en `output` cuando termina, o el error en `error`. Si falla a medio camino, `output` puede estar incompleto.
- Las sesiones viven en la memoria de OMP: cuando lo cierras, se terminan.

OpenCode también tiene modo servidor (`opencode serve`) e interfaz web (`opencode web`), que se usan aparte de este paquete.

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/opencode-harness/)
