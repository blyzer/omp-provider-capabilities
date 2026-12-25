# @omp-provider-capabilities/opencode-harness

Usa OpenCode como agente de programación externo desde OMPv1, mediante el `@opencode/sdk` oficial.

## Herramientas

| Herramienta | Función |
|---|---|
| `opencode_spawn` | Inicia una sesión de OpenCode con la tarea indicada en `task`; `workspacePath` es opcional |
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

El manifiesto declara el ajuste `opencodeHarness.enabled` (activado por defecto), pero la extensión todavía no lo consulta: cambiarlo no desactiva nada. Si no quieres usar el paquete, desinstálalo.

## Limitaciones

- `opencode_status` devuelve el estado, la duración y, cuando la sesión termina, la respuesta del agente en `output` o el error en `error`. Si la ejecución falla a medias, `output` puede estar incompleto.
- El adaptador no mide los tokens: siempre aparecen como 0.
- OpenCode gestiona internamente las aprobaciones de herramientas. El adaptador no las muestra en OMP y sus herramientas no permiten responderlas: configura los permisos en OpenCode.
- El modelo se elige en la configuración de OpenCode; `opencode_spawn` no lo recibe.

## Más información

- [README del paquete (en inglés)](../../../../packages/opencode-harness/README.md)
- [Índice en español](../INDEX.md)
