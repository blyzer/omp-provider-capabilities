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
| `claude_code_spawn` | Inicia una sesión con una tarea (`task`) y, si quieres, un directorio de trabajo (`workspacePath`) |
| `claude_code_status` | Devuelve el estado y la duración de la sesión |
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

El paquete declara estos ajustes y OMPv1 los muestra en su interfaz, pero el código todavía no los lee: cambiarlos no tiene efecto.

## Límites y advertencias

- Las sesiones corren en modo `acceptEdits`: **Claude edita archivos sin pedirte permiso**. Úsalo en un repositorio con los cambios guardados.
- Ninguna herramienta de OMP responde las demás solicitudes de permiso. Configura los permisos en Claude Code.
- Cada sesión llega hasta 50 turnos.
- `claude_code_spawn` acepta un parámetro `model`, pero por ahora no lo aplica: se usa el modelo por defecto del SDK.
- `claude_code_status` no devuelve el texto de la respuesta del agente. Los cambios los verás en el directorio de trabajo.
- El adaptador no cuenta los tokens ni el costo: en `claude_code_status` siempre salen en 0.
- Las sesiones viven en la memoria de OMP: cuando lo cierras, se terminan.

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/claude-code/)
