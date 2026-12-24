# @omp-provider-capabilities/grok-build

Pone a Grok Build a trabajar como agente externo desde OMPv1. Lo ejecuta con `grok agent stdio` y se comunica con él por ACP, mediante el cliente que trae [harness](harness.md).

## Instalación

```sh
omp plugin install @omp-provider-capabilities/grok-build
```

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `grok_build_spawn` | Inicia una sesión con una tarea (`task`) y, si quieres, un directorio de trabajo (`workspacePath`) |
| `grok_build_status` | Devuelve el estado y la duración de la sesión |
| `grok_build_cancel` | Cancela una sesión en curso |

## Requisitos

- La CLI de Grok Build instalada y lista para usar: el comando `grok agent stdio` tiene que funcionar.
- Si `grok` no está en el PATH, pon su ruta en `GROK_BUILD_PATH`.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `grok-build.enabled` | `true` | Activar el adaptador de Grok Build |

El paquete declara este ajuste y OMPv1 lo muestra en su interfaz, pero el código todavía no lo lee: cambiarlo no apaga nada.

## Límites y advertencias

- El agente depende de una conexión stdio activa: si cierras OMP, también se detiene. Para tareas de fondo o CI/CD, mira las [alternativas a ACP](harness.md#acp-necesita-una-conexión-activa).
- Ninguna herramienta de OMP responde las solicitudes de permiso del agente. Configura los permisos en la propia CLI.
- `grok_build_status` no devuelve el texto de la respuesta del agente. Los cambios los verás en el directorio de trabajo.
- El adaptador no cuenta los tokens: en `grok_build_status` siempre salen en 0.

Grok Build también tiene un servidor WebSocket (`grok agent serve`) y un modo relay para ejecuciones desacopladas. Para el batch y las herramientas agénticas de xAI, mira [xai](xai.md).

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/grok-build/)
