# @omp-provider-capabilities/opencode-harness

Usa OpenCode como agente de programación externo desde OMPv1, mediante el `@opencode/sdk` oficial.

## Herramientas

| Herramienta | Función |
|---|---|
| `opencode_spawn` | Inicia una sesión de OpenCode con la tarea indicada en `task`; `workspacePath` y `model` son opcionales |
| `opencode_status` | Consulta el estado; cuando la sesión termina, incluye la respuesta o el error |
| `opencode_cancel` | Cancela una sesión en curso |

OpenCode también ofrece, fuera de este adaptador, un modo servidor (`opencode serve`) y una interfaz web (`opencode web`).

## Requisitos

- `@opencode/sdk` (dependencia peer opcional).
- La CLI de OpenCode instalada y autenticada.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/opencode-harness
cd ~/.omp/plugins
npm install @opencode/sdk
```

Instala el SDK dentro de `~/.omp/plugins`: desde otro directorio, el plugin no lo encontrará.

## Ajustes

Con `opencodeHarness.enabled` en `false` no se registran las herramientas del paquete. Para desactivarlo, usa `omp plugin config set @omp-provider-capabilities/opencode-harness opencodeHarness.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {opencode-harness: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Limitaciones

- `opencode_status` devuelve el estado, la duración y, cuando la sesión termina, la respuesta del agente en `output` o el error en `error`. Si la ejecución falla a medias, `output` puede estar incompleto.
- `usage` suma los tokens de todas las llamadas al modelo, incluidas las de los subagentes, y en `requests` los pasos de los agentes. También suma el coste en dólares que estima OpenCode. `inputTokens` no incluye los tokens en caché.
- Si la configuración de OpenCode hace que el agente pida permiso, **las herramientas lo rechazan**, porque nadie puede responder, y `opencode_status` muestra la solicitud en `declinedPermissions`. El agente sigue sin ese permiso. Para permitir algo, ponlo en `allow` en la configuración de OpenCode. Las preguntas al usuario también se descartan.
- Desde código, `createOpenCodeAdapter()` espera tu respuesta: lee `status().pendingApprovals` y contesta con `approve()`, o pasa `permissions: "decline"` o `"approve"`. Aprobar vale solo para esa solicitud; rechazar una rechaza también las demás del mismo paso.
- La sesión dura hasta que terminan también sus subagentes y los comandos en segundo plano. Si solo quedan comandos, espera hasta 10 minutos, porque un servidor nunca termina; después OpenCode los detiene. Desde código se cambia con `shellWaitMs`.
- Indica el modelo en `model` como `proveedor/modelo`, con los identificadores de OpenCode. Si no lo indicas, se usa el de la configuración de OpenCode.

## Más información

- [README del paquete (en inglés)](../../../../packages/opencode-harness/README.md)
- [Índice en español](../INDEX.md)
