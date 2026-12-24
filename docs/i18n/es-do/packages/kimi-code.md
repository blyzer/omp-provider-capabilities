# @omp-provider-capabilities/kimi-code

Pone a Kimi Code a trabajar como agente externo desde OMPv1. Lo ejecuta con `kimi acp` y se comunica con él por ACP, mediante el cliente que trae [harness](harness.md).

## Instalación

```sh
omp plugin install @omp-provider-capabilities/kimi-code
```

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `kimi_code_spawn` | Inicia una sesión con una tarea (`task`) y, si quieres, un directorio de trabajo (`workspacePath`) |
| `kimi_code_status` | Devuelve el estado y la duración de la sesión |
| `kimi_code_cancel` | Cancela una sesión en curso |

## Requisitos

- La CLI de Kimi Code instalada y lista para usar: el comando `kimi acp` tiene que funcionar.
- Si `kimi` no está en el PATH, pon su ruta en `KIMI_CODE_PATH`.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `kimi-code.enabled` | `true` | Activar el adaptador de Kimi Code |

El paquete declara este ajuste y OMPv1 lo muestra en su interfaz, pero el código todavía no lo lee: cambiarlo no apaga nada.

## Límites y advertencias

- El agente depende de una conexión stdio activa: si cierras OMP, también se detiene. Para tareas de fondo o CI/CD, mira las [alternativas a ACP](harness.md#acp-necesita-una-conexión-activa).
- Ninguna herramienta de OMP responde las solicitudes de permiso del agente. Configura los permisos en la propia CLI.
- `kimi_code_status` no devuelve el texto de la respuesta del agente. Los cambios los verás en el directorio de trabajo.
- El adaptador no cuenta los tokens: en `kimi_code_status` siempre salen en 0.

Kimi Code también tiene un servidor web con API REST y WebSocket (`kimi web`) y un modo headless (`kimi -p`). Para usar los modelos de Kimi desde tu propio código, mira [kimi](kimi.md).

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/kimi-code/)
