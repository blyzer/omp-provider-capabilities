# @omp-provider-capabilities/muse-code-harness

Usa Muse Code, de Meta, como agente de programación externo desde OMPv1, mediante el `@muse-code/sdk` oficial y el protocolo MSP (Muse Session Protocol).

## Herramientas

| Herramienta | Función |
|---|---|
| `muse_code_spawn` | Inicia una sesión de Muse Code con la tarea indicada en `task`; `workspacePath` es opcional |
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

El manifiesto declara el ajuste `museCodeHarness.enabled` (activado por defecto), pero la extensión todavía no lo consulta: cambiarlo no desactiva nada. Si no quieres usar el paquete, desinstálalo.

## Limitaciones

- `muse_code_status` devuelve el estado, la duración y, cuando la sesión termina, la respuesta del agente en `output` o el error en `error`. Si la ejecución falla a medias, `output` puede estar incompleto.
- **El adaptador responde a las solicitudes de aprobación eligiendo siempre la primera opción disponible**, sin consultarte. Úsalo solo en espacios de trabajo donde eso sea aceptable.

## Más información

- [README del paquete (en inglés)](../../../../packages/muse-code-harness/README.md)
- [Índice en español](../INDEX.md)
