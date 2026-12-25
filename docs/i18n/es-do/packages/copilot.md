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
| `copilot_spawn` | Inicia una sesión con una tarea (`task`) y, si quieres, un directorio de trabajo (`workspacePath`) |
| `copilot_status` | Devuelve el estado y, cuando la sesión termina, la respuesta o el error |
| `copilot_cancel` | Cancela una sesión en curso |

## Requisitos

El SDK `@microsoft/copilot-sdk`, que es una dependencia peer opcional. Se instala aparte, con los comandos de arriba. Sin él, la sesión falla con un error que te lo dice.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `copilot.enabled` | `true` | Activar el adaptador de GitHub Copilot |

El paquete declara este ajuste y OMPv1 lo muestra en su interfaz, pero el código todavía no lo lee: cambiarlo no apaga nada.

## Uso desde código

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

## Límites y advertencias

- El adaptador **aprueba automáticamente** todos los permisos que pide Copilot. Úsalo solo en proyectos donde eso no sea un problema.
- Puedes tener varias sesiones a la vez, pero no retomarlas después ni elegir el modelo desde la herramienta.
- `copilot_status` te devuelve la respuesta del agente en `output` cuando termina, o el error en `error`. Si falla a medio camino, `output` puede estar incompleto.
- El adaptador no cuenta los tokens: en `copilot_status` siempre salen en 0.
- Las sesiones viven en la memoria de OMP: cuando lo cierras, se terminan.

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/copilot/)
