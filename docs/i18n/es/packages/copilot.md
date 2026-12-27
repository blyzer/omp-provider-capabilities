# @omp-provider-capabilities/copilot

Usa GitHub Copilot como agente de programación externo desde OMPv1, mediante el `@microsoft/copilot-sdk` oficial.

## Herramientas

| Herramienta | Función |
|---|---|
| `copilot_spawn` | Inicia una sesión de GitHub Copilot con la tarea indicada en `task`; `workspacePath` y `model` son opcionales |
| `copilot_status` | Consulta el estado; cuando la sesión termina, incluye la respuesta o el error |
| `copilot_cancel` | Cancela una sesión en curso |

También puedes usarlo desde tu código:

```typescript
import { createCopilotAdapter } from "@omp-provider-capabilities/copilot";

const adapter = createCopilotAdapter({ permissions: "decline" });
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

Con `copilot.enabled` en `false` no se registran las herramientas del paquete. Para desactivarlo, usa `omp plugin config set @omp-provider-capabilities/copilot copilot.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {copilot: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Limitaciones

- `copilot_status` devuelve el estado, la duración y, cuando la sesión termina, la respuesta del agente en `output` o el error en `error`. Si la ejecución falla a medias, `output` puede estar incompleto.
- `usage` suma los tokens y las peticiones de todas las llamadas al modelo, incluidas las de los subagentes. `inputTokens` incluye los tokens en caché. No incluye el coste, porque Copilot no lo indica en dólares.
- **Las herramientas rechazan las solicitudes de permiso de Copilot**, porque nadie puede responderlas, y `copilot_status` las muestra en `declinedPermissions`. Para aprobarlas todas sin preguntar, usa `omp plugin config set @omp-provider-capabilities/copilot copilot.permissions approve` y reinicia OMP; hazlo solo si te parece aceptable en todos tus proyectos. Las solicitudes que una política reserva a una persona se siguen rechazando. Los archivos de un proyecto y las variables de entorno no pueden cambiar este ajuste. Si los archivos `.env` de un proyecto definen una variable que decide dónde están los archivos de OMP, como `HOME` o `XDG_DATA_HOME`, allí siempre se rechazan. Lo mismo ocurre en Linux tras `/fork` o `/restart` si guardas los archivos de OMP fuera de `~/.omp`, y en cualquier sistema si `PI_CODING_AGENT_DIR` contiene una ruta relativa, o `XDG_DATA_HOME` una que lleva a una carpeta con archivos de OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {copilot: {permissions: approve}}` en `~/.omp/agent/config.yml`.
- Desde código, `createCopilotAdapter()` espera tu respuesta: lee `status().pendingApprovals` y contesta con `approve()`, o pasa `permissions: "decline"` o `"approve"`.
- Admite varias sesiones a la vez, pero no sesiones persistentes ni reanudación.
- Indica el modelo en `model`, con los identificadores de Copilot. Si no lo indicas, Copilot usa el suyo por defecto.

## Más información

- [README del paquete (en inglés)](../../../../packages/copilot/README.md)
- [Índice en español](../INDEX.md)
