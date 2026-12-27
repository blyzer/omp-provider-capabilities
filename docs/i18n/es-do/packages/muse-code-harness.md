# @omp-provider-capabilities/muse-code-harness

Pone a Muse Code, el agente de programación de Meta, a trabajar desde OMPv1 con el `@muse-code/sdk` oficial, que usa el protocolo MSP (Muse Session Protocol).

## Instalación

```sh
omp plugin install @omp-provider-capabilities/muse-code-harness
cd ~/.omp/plugins
npm install @muse-code/sdk
```

El SDK tiene que quedar dentro de `~/.omp/plugins`; si lo instalas en otro directorio, el plugin no lo encuentra.

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `muse_code_spawn` | Inicia una sesión con una tarea (`task`) y, si quieres, un directorio de trabajo (`workspacePath`) y un modelo (`model`) |
| `muse_code_status` | Devuelve el estado y, cuando la sesión termina, la respuesta o el error |
| `muse_code_cancel` | Cancela una sesión en curso |

## Requisitos

- El SDK `@muse-code/sdk`, que es una dependencia peer opcional. Se instala aparte, con los comandos de arriba.
- La CLI de Muse Code (`muse`) instalada y con la sesión iniciada.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `museCodeHarness.enabled` | `true` | Activar el adaptador de Muse Code |
| `museCodeHarness.permissions` | `decline` | Qué hacer cuando el agente pide permiso: `decline` (rechazar) o `approve` (aprobar todo) |

Con `museCodeHarness.enabled` en `false` no se registran las herramientas del paquete. Para apagarlo, usa `omp plugin config set @omp-provider-capabilities/muse-code-harness museCodeHarness.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {muse-code-harness: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Límites y advertencias

- **Las herramientas rechazan los permisos que pide Muse Code**, porque nadie puede contestarlos, y `muse_code_status` los muestra en `declinedPermissions`. Para aprobarlos todos sin preguntar, usa `omp plugin config set @omp-provider-capabilities/muse-code-harness museCodeHarness.permissions approve` y reinicia OMP; hazlo solo si no te preocupa en ninguno de tus proyectos. Las solicitudes que una política reserva a una persona se siguen rechazando. Ni los archivos de un proyecto ni las variables de entorno pueden cambiar este ajuste. Si los archivos `.env` de un proyecto definen una variable que decide dónde están los archivos de OMP, como `HOME` o `XDG_DATA_HOME`, ahí siempre se rechazan. Lo mismo pasa en Linux después de `/fork` o `/restart` si tienes los archivos de OMP fuera de `~/.omp`, y en cualquier sistema si `PI_CODING_AGENT_DIR` tiene una ruta relativa, o `XDG_DATA_HOME` una que lleva a una carpeta con archivos de OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {muse-code-harness: {permissions: approve}}` en `~/.omp/agent/config.yml`.
- Desde código, `createMuseCodeAdapter()` espera tu respuesta: lee `status().pendingApprovals` y contesta con `approve()`, o pasa `permissions: "decline"` o `"approve"`.
- Pasa el modelo en `model`, con los identificadores de Muse Code. Si no lo pasas, Muse Code usa el suyo por defecto.
- El agente no se para a hacer preguntas, porque nadie puede contestarlas.
- `muse_code_status` te devuelve la respuesta del agente en `output` cuando termina, o el error en `error`. Si falla a medio camino, `output` puede estar incompleto.
- Las sesiones viven en la memoria de OMP: cuando lo cierras, se terminan.

Para usar los modelos Muse desde tu propio código, mira [meta](meta.md).

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/muse-code-harness/)
