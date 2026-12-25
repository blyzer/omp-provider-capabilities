# @omp-provider-capabilities/copilot

Usa GitHub Copilot como agente de programación externo desde OMPv1, mediante el `@microsoft/copilot-sdk` oficial.

## Herramientas

| Herramienta | Función |
|---|---|
| `copilot_spawn` | Inicia una sesión de GitHub Copilot con la tarea indicada en `task`; `workspacePath` es opcional |
| `copilot_status` | Consulta el estado; cuando la sesión termina, incluye la respuesta o el error |
| `copilot_cancel` | Cancela una sesión en curso |

También puedes usarlo desde tu código:

```typescript
import { createCopilotAdapter } from "@omp-provider-capabilities/copilot";

const adapter = createCopilotAdapter();
const session = await adapter.start({
  task: "Implement a binary search tree",
  workspacePath: "/path/to/project",
});

for await (const event of adapter.events(session)) {
  console.log(event.type, event);
}

await adapter.dispose();
```

## Requisitos

- `@microsoft/copilot-sdk` (dependencia peer opcional). Si falta, la sesión falla con un error que indica cómo instalarlo.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/copilot
cd ~/.omp/plugins
npm install @microsoft/copilot-sdk
```

Instala el SDK dentro de `~/.omp/plugins`: desde otro directorio, el plugin no lo encontrará.

## Ajustes

El manifiesto declara el ajuste `copilot.enabled` (activado por defecto), pero la extensión todavía no lo consulta: cambiarlo no desactiva nada. Si no quieres usar el paquete, desinstálalo.

## Limitaciones

- `copilot_status` devuelve el estado, la duración y, cuando la sesión termina, la respuesta del agente en `output` o el error en `error`. Si la ejecución falla a medias, `output` puede estar incompleto.
- El adaptador no mide los tokens: siempre aparecen como 0.
- **El adaptador aprueba automáticamente todas las solicitudes de permiso de Copilot.** Úsalo solo en espacios de trabajo donde eso sea aceptable.
- Admite varias sesiones a la vez, pero no sesiones persistentes, reanudación ni selección de modelo.

## Más información

- [README del paquete (en inglés)](../../../../packages/copilot/README.md)
- [Índice en español](../INDEX.md)
