# @omp-provider-capabilities/claude-code

Usa Claude Code como agente de programación externo desde OMPv1, mediante el `@anthropic-ai/claude-agent-sdk` oficial.

## Herramientas

| Herramienta | Función |
|---|---|
| `claude_code_spawn` | Inicia una sesión de Claude Code con la tarea indicada en `task`; `workspacePath` es opcional |
| `claude_code_status` | Consulta el estado de la sesión |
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

El manifiesto declara `claudeCode.enabled` (activado por defecto) y `claudeCode.model`, pero la extensión todavía no los consulta.

## Limitaciones

- `claude_code_status` devuelve el estado y la duración de la sesión, no el texto de la respuesta. Para leer los mensajes desde tu código, usa `events()` del adaptador.
- El adaptador no mide los tokens ni el costo: siempre aparecen como 0.
- Las sesiones usan el modo de permisos `acceptEdits`: **Claude Code edita archivos del espacio de trabajo sin pedir confirmación**. Las herramientas de OMP no permiten responder a las demás solicitudes de permiso; configura los permisos en Claude Code. Cada sesión tiene un máximo de 50 turnos.
- `claude_code_spawn` acepta un parámetro `model`, pero por ahora no lo transmite a la sesión.

## Más información

- [README del paquete (en inglés)](../../../../packages/claude-code/README.md)
- [Índice en español](../INDEX.md)
