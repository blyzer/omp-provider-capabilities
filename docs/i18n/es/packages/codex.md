# @omp-provider-capabilities/codex

Usa OpenAI Codex como agente de programación externo desde OMPv1, mediante el `@openai/codex-sdk` oficial. No agrega otro proveedor de chat: para la inferencia, `openai-codex-*` sigue siendo nativo de OMP.

## Herramientas

| Herramienta | Función |
|---|---|
| `codex_spawn` | Inicia una sesión de Codex con la tarea indicada en `task`; `workspacePath` y `model` son opcionales |
| `codex_status` | Consulta el estado; cuando la sesión termina, incluye la respuesta o el error |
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

Con `codex.enabled` en `false` no se registran las herramientas del paquete. Para desactivarlo, usa `omp plugin config set @omp-provider-capabilities/codex codex.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {codex: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Limitaciones

- `codex_status` devuelve el estado, la duración y, cuando la sesión termina, la respuesta del agente en `output` o el error en `error`. Si la ejecución falla a medias, `output` puede estar incompleto.
- Las herramientas de OMP no permiten responder a las solicitudes de permiso del agente. Configura los permisos en Codex.
- Codex se inicia sin comprobar que el directorio sea un repositorio Git, así que revisa bien el `workspacePath` que indiques.

## Más información

- [README del paquete (en inglés)](../../../../packages/codex/README.md)
- [Índice en español](../INDEX.md)
