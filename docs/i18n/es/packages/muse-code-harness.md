# @omp-provider-capabilities/muse-code-harness

Usa Muse Code, de Meta, como agente de programación externo desde OMPv1, mediante el `@muse-code/sdk` oficial y el protocolo MSP (Muse Session Protocol).

## Herramientas

| Herramienta | Función |
|---|---|
| `muse_code_spawn` | Inicia una sesión de Muse Code con la tarea indicada en `task`; `workspacePath` y `model` son opcionales |
| `muse_code_status` | Consulta el estado; cuando la sesión termina, incluye la respuesta o el error |
| `muse_code_cancel` | Cancela una sesión en curso |

Para usar los modelos Muse en un bucle de agente propio, consulta [meta](meta.md).

## Requisitos

- `@muse-code/sdk` (dependencia peer opcional).
- La CLI de Muse Code (`muse`) instalada y autenticada.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/muse-code-harness
cd ~/.omp/plugins
npm install @muse-code/sdk
```

Instala el SDK dentro de `~/.omp/plugins`: desde otro directorio, el plugin no lo encontrará.

## Ajustes

Con `museCodeHarness.enabled` en `false` no se registran las herramientas del paquete. Para desactivarlo, usa `omp plugin config set @omp-provider-capabilities/muse-code-harness museCodeHarness.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {muse-code-harness: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Limitaciones

- `muse_code_status` devuelve el estado, la duración y, cuando la sesión termina, la respuesta del agente en `output` o el error en `error`. Si la ejecución falla a medias, `output` puede estar incompleto.
- **Las herramientas rechazan las solicitudes de permiso de Muse Code**, porque nadie puede responderlas, y `muse_code_status` las muestra en `declinedPermissions`. Para aprobarlas todas sin preguntar, usa `omp plugin config set @omp-provider-capabilities/muse-code-harness museCodeHarness.permissions approve` y reinicia OMP; hazlo solo si te parece aceptable en todos tus proyectos. Las solicitudes que una política reserva a una persona se siguen rechazando. Los archivos de un proyecto y las variables de entorno no pueden cambiar este ajuste. Si los archivos `.env` de un proyecto definen una variable que decide dónde están los archivos de OMP, como `HOME` o `XDG_DATA_HOME`, allí siempre se rechazan. Lo mismo ocurre en Linux tras `/fork` o `/restart` si guardas los archivos de OMP fuera de `~/.omp`, y en cualquier sistema si `PI_CODING_AGENT_DIR` contiene una ruta relativa, o `XDG_DATA_HOME` una que lleva a una carpeta con archivos de OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {muse-code-harness: {permissions: approve}}` en `~/.omp/agent/config.yml`.
- Desde código, `createMuseCodeAdapter()` espera tu respuesta: lee `status().pendingApprovals` y contesta con `approve()`, o pasa `permissions: "decline"` o `"approve"`.
- Indica el modelo en `model`, con los identificadores de Muse Code. Si no lo indicas, Muse Code usa el suyo por defecto.
- El agente no se detiene a hacer preguntas, porque nadie puede responderlas.

## Más información

- [README del paquete (en inglés)](../../../../packages/muse-code-harness/README.md)
- [Índice en español](../INDEX.md)
