# @omp-provider-capabilities/claude-code

Pone a Claude Code a trabajar como agente externo desde OMPv1, con el `@anthropic-ai/claude-agent-sdk` oficial. Le das una tarea, corre de fondo y puedes consultarlo o cancelarlo cuando quieras.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/claude-code
cd ~/.omp/plugins
npm install @anthropic-ai/claude-agent-sdk
```

El SDK tiene que quedar dentro de `~/.omp/plugins`; si lo instalas en otro directorio, el plugin no lo encuentra.

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `claude_code_spawn` | Inicia una sesión con una tarea (`task`) y, si quieres, un directorio de trabajo (`workspacePath`) y un modelo (`model`) |
| `claude_code_status` | Devuelve el estado y, cuando la sesión termina, la respuesta o el error |
| `claude_code_cancel` | Cancela una sesión en curso |

## Requisitos

- `ANTHROPIC_API_KEY` definida. El adaptador la exige, aunque ya hayas iniciado sesión en la CLI.
- El SDK `@anthropic-ai/claude-agent-sdk`, que es una dependencia peer opcional. Se instala aparte, con los comandos de arriba.
- La CLI de Claude Code instalada.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `claudeCode.enabled` | `true` | Activar el adaptador de Claude Code |
| `claudeCode.model` | (vacío) | Modelo de Claude por defecto |

Con `claudeCode.enabled` en `false` no se registran las herramientas del paquete. `claudeCode.model` es el modelo que se usa cuando `claude_code_spawn` no recibe `model`. Para apagarlo, usa `omp plugin config set @omp-provider-capabilities/claude-code claudeCode.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {claude-code: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Límites y advertencias

- Las sesiones corren en modo `acceptEdits`: **Claude edita archivos sin pedirte permiso**. Úsalo en un repositorio con los cambios guardados.
- Los archivos protegidos, como los de `.git/hooks`, no los edita. Todo lo demás que necesite permiso, incluida la mayoría de los comandos de shell, como `npm test`, se rechaza porque nadie puede contestar. `claude_code_status` muestra lo rechazado en `declinedPermissions`. El agente sigue sin ese paso, así que una sesión puede terminar como `completed` aunque falte algo.
- Para permitir un comando en todos tus proyectos, pon una regla en `~/.claude/settings.json`, por ejemplo `{"permissions": {"allow": ["Bash(npm test:*)"]}}`. Esa regla no cubre un comando con una sustitución, como `npm test -- $(date)`: para eso hace falta una regla con el comando exacto, `Bash(npm test -- $(date))`.
- Cada sesión llega hasta 50 turnos.
- `claude_code_status` te devuelve la respuesta del agente en `output` cuando termina, o el error en `error`. Si falla a medio camino, `output` puede estar incompleto.
- Las sesiones viven en la memoria de OMP: cuando lo cierras, se terminan.

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/claude-code/)
