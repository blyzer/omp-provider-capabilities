# @omp-provider-capabilities/codex

Usa OpenAI Codex como agente de programación externo desde OMPv1, mediante el `@openai/codex-sdk` oficial. No agrega otro proveedor de chat: para la inferencia, `openai-codex-*` sigue siendo nativo de OMP.

## Herramientas

| Herramienta | Función |
|---|---|
| `codex_spawn` | Inicia una sesión de Codex con la tarea indicada en `task`; `workspacePath` y `model` son opcionales |
| `codex_status` | Consulta el estado de la sesión |
| `codex_cancel` | Cancela una sesión en curso |

El adaptador transmite los eventos con `thread.runStreamed()` y toma el consumo de los eventos `turn.completed`.

## Requisitos

- `@openai/codex-sdk` (dependencia peer opcional).
- Una sesión iniciada con Codex CLI o ChatGPT, o bien `OPENAI_API_KEY`. Si esta no está definida, se usa `CODEX_API_KEY`.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/codex
cd ~/.omp/plugins
npm install @openai/codex-sdk
```

Instala el SDK dentro de `~/.omp/plugins`: desde otro directorio, el plugin no lo encontrará.

## Ajustes

El manifiesto declara el ajuste `codex.enabled` (activado por defecto), pero la extensión todavía no lo consulta: cambiarlo no desactiva nada. Si no quieres usar el paquete, desinstálalo.

## Limitaciones

- `codex_status` devuelve el estado y el consumo de la sesión, no el texto de la respuesta. Para leer los mensajes desde tu código, usa `events()` del adaptador.
- Las herramientas de OMP no permiten responder a las solicitudes de permiso del agente. Configura los permisos en Codex.
- Codex se inicia sin comprobar que el directorio sea un repositorio Git, así que revisa bien el `workspacePath` que indiques.

## Más información

- [README del paquete (en inglés)](../../../../packages/codex/README.md)
- [Índice en español](../INDEX.md)
