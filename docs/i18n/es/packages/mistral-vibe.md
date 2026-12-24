# @omp-provider-capabilities/mistral-vibe

Usa Mistral Vibe como agente de programación externo desde OMPv1. El adaptador ejecuta `vibe-acp`, el binario ACP del fabricante, y se comunica con él mediante el cliente de [harness](harness.md). Los lotes y las herramientas de la API de Mistral están en [mistral](mistral.md).

## Herramientas

| Herramienta | Función |
|---|---|
| `mistral_vibe_spawn` | Inicia una sesión de Mistral Vibe con la tarea indicada en `task`; `workspacePath` es opcional |
| `mistral_vibe_status` | Consulta el estado de la sesión |
| `mistral_vibe_cancel` | Cancela una sesión en curso |

## Requisitos

Instala la CLI de Vibe, que incluye `vibe` y `vibe-acp`:

```sh
curl -LsSf https://mistral.ai/vibe/install.sh | bash
# o bien: uv tool install --python 3.14 mistral-vibe

command -v vibe-acp
```

Luego ejecuta `vibe` una vez para autenticarte, con el navegador o con una clave de API. Vibe guarda su configuración en `~/.vibe/`.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/mistral-vibe
```

## Configuración

| Variable | Uso |
|---|---|
| `MISTRAL_VIBE_ACP_PATH` | Ruta del ejecutable, si `vibe-acp` no está en el PATH |
| `VIBE_ACP_PATH` | Alternativa; se usa si la anterior no está definida |

El manifiesto declara el ajuste `mistral-vibe.enabled` (activado por defecto), pero la extensión todavía no lo consulta: cambiarlo no desactiva nada. Si no quieres usar el paquete, desinstálalo.

## Limitaciones

- La sesión depende de una conexión stdio activa: si OMP termina, el agente también.
- `mistral_vibe_status` devuelve el estado y la duración de la sesión, no el texto de la respuesta. El adaptador no mide los tokens: siempre aparecen como 0.
- Las herramientas no permiten responder a las solicitudes de permiso del agente. Configura los permisos en la propia CLI antes de iniciar una sesión.
- Una sesión solo puede reanudarse desde código, con el método `resume()` del adaptador.

## Documentación del fabricante

- [Usar Vibe en otros IDE](https://docs.mistral.ai/vibe/code/use-vibe-in-other-ides)
- [Configuración de ACP](https://github.com/mistralai/mistral-vibe/blob/main/docs/acp-setup.md)

## Más información

- [README del paquete (en inglés)](../../../../packages/mistral-vibe/README.md)
- [Índice en español](../INDEX.md)
