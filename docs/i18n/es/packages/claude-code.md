# @omp-provider-capabilities/claude-code

Usa Claude Code como agente de programación externo desde OMPv1, mediante el `@anthropic-ai/claude-agent-sdk` oficial.

## Herramientas

| Herramienta | Función |
|---|---|
| `claude_code_spawn` | Inicia una sesión de Claude Code con la tarea indicada en `task`; `workspacePath` y `model` son opcionales |
| `claude_code_status` | Consulta el estado; cuando la sesión termina, incluye la respuesta o el error |
| `claude_code_cancel` | Cancela una sesión en curso |

El paquete exporta `ClaudeCodeAdapter` y `createClaudeCodeAdapter` para usarlo desde tu código.

## Requisitos

- `@anthropic-ai/claude-agent-sdk` (dependencia peer opcional).
- La CLI de Claude Code instalada.
- `ANTHROPIC_API_KEY` definida. Es obligatoria aunque hayas iniciado sesión en la CLI: sin ella, `claude_code_spawn` devuelve un error.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/claude-code
cd ~/.omp/plugins
npm install @anthropic-ai/claude-agent-sdk
```

Instala el SDK dentro de `~/.omp/plugins`: desde otro directorio, el plugin no lo encontrará.

## Ajustes

Con `claudeCode.enabled` en `false` no se registran las herramientas del paquete. `claudeCode.model` es el modelo que se usa cuando `claude_code_spawn` no recibe `model`. Para desactivarlo, usa `omp plugin config set @omp-provider-capabilities/claude-code claudeCode.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {claude-code: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Limitaciones

- `claude_code_status` devuelve el estado, la duración y, cuando la sesión termina, la respuesta del agente en `output` o el error en `error`. Si la ejecución falla a medias, `output` puede estar incompleto.
- Las sesiones usan el modo de permisos `acceptEdits`: **Claude Code edita archivos del espacio de trabajo sin pedir confirmación**. Se exceptúan los archivos protegidos, como los de `.git/hooks`. Todo lo demás que necesite permiso, incluida la mayoría de los comandos de shell, como `npm test`, se rechaza porque nadie puede responder. `claude_code_status` muestra lo rechazado en `declinedPermissions`. El agente sigue sin ese paso, así que una sesión puede terminar como `completed` aunque falte algo. Para permitir un comando en todos tus proyectos, añade una regla en `~/.claude/settings.json`, por ejemplo `{"permissions": {"allow": ["Bash(npm test:*)"]}}`. Esa regla no cubre un comando con una sustitución, como `npm test -- $(date)`: para eso hace falta una regla con el comando exacto, `Bash(npm test -- $(date))`. Cada sesión tiene un máximo de 50 turnos.

## Más información

- [README del paquete (en inglés)](../../../../packages/claude-code/README.md)
- [Índice en español](../INDEX.md)
