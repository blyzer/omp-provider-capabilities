# @omp-provider-capabilities/copilot

Pone a GitHub Copilot a trabajar como agente externo desde OMPv1, con el `@microsoft/copilot-sdk` oficial.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/copilot
cd ~/.omp/plugins
npm install @microsoft/copilot-sdk
```

El SDK tiene que quedar dentro de `~/.omp/plugins`; si lo instalas en otro directorio, el plugin no lo encuentra.

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `copilot_spawn` | Inicia una sesión con una tarea (`task`) y, si quieres, un directorio de trabajo (`workspacePath`) y un modelo (`model`) |
| `copilot_status` | Devuelve el estado y, cuando la sesión termina, la respuesta o el error |
| `copilot_cancel` | Cancela una sesión en curso |

## Requisitos

El SDK `@microsoft/copilot-sdk`, que es una dependencia peer opcional. Se instala aparte, con los comandos de arriba. Sin él, la sesión falla con un error que te lo dice.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `copilot.enabled` | `true` | Activar el adaptador de GitHub Copilot |
| `copilot.permissions` | `decline` | Qué hacer cuando el agente pide permiso: `decline` (rechazar) o `approve` (aprobar todo) |

Con `copilot.enabled` en `false` no se registran las herramientas del paquete. Para apagarlo, usa `omp plugin config set @omp-provider-capabilities/copilot copilot.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {copilot: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Uso desde código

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

## Límites y advertencias

- **Las herramientas rechazan los permisos que pide Copilot**, porque nadie puede contestarlos, y `copilot_status` los muestra en `declinedPermissions`. Para aprobarlos todos sin preguntar, usa `omp plugin config set @omp-provider-capabilities/copilot copilot.permissions approve` y reinicia OMP; hazlo solo si no te preocupa en ninguno de tus proyectos. Las solicitudes que una política reserva a una persona se siguen rechazando. Ni los archivos de un proyecto ni las variables de entorno pueden cambiar este ajuste. Si los archivos `.env` de un proyecto definen una variable que decide dónde están los archivos de OMP, como `HOME` o `XDG_DATA_HOME`, ahí siempre se rechazan. Lo mismo pasa en Linux después de `/fork` o `/restart` si tienes los archivos de OMP fuera de `~/.omp`, y en cualquier sistema si `PI_CODING_AGENT_DIR` tiene una ruta relativa, o `XDG_DATA_HOME` una que lleva a una carpeta con archivos de OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {copilot: {permissions: approve}}` en `~/.omp/agent/config.yml`.
- Desde código, `createCopilotAdapter()` espera tu respuesta: lee `status().pendingApprovals` y contesta con `approve()`, o pasa `permissions: "decline"` o `"approve"`.
- Puedes tener varias sesiones a la vez, pero no retomarlas después.
- Pasa el modelo en `model`, con los identificadores de Copilot. Si no lo pasas, Copilot usa el suyo por defecto.
- `copilot_status` te devuelve la respuesta del agente en `output` cuando termina, o el error en `error`. Si falla a medio camino, `output` puede estar incompleto.
- `usage` suma los tokens y las peticiones de todas las llamadas al modelo, también las de los subagentes. `inputTokens` incluye los tokens en caché. No trae el costo, porque Copilot no lo da en dólares.
- Las sesiones viven en la memoria de OMP: cuando lo cierras, se terminan.

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/copilot/)
