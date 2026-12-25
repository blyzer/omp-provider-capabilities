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
- El adaptador no mide los tokens: siempre aparecen como 0.
- OpenCode gestiona internamente las aprobaciones de herramientas. El adaptador no las muestra en OMP y sus herramientas no permiten responderlas: configura los permisos en OpenCode.
- Indica el modelo en `model` como `proveedor/modelo`, con los identificadores de OpenCode. Si no lo indicas, se usa el de la configuración de OpenCode.

## Más información

- [README del paquete (en inglés)](../../../../packages/opencode-harness/README.md)
- [Índice en español](../INDEX.md)
