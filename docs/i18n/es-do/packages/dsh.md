# @omp-provider-capabilities/dsh

Pone a DeepSeek Harness (DSH) a trabajar como agente externo desde OMPv1. Lo ejecuta con `dsh acp` y se comunica con él por ACP, mediante el cliente que trae [harness](harness.md).

## Instalación

```sh
omp plugin install @omp-provider-capabilities/dsh
```

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `dsh_spawn` | Inicia una sesión con una tarea (`task`) y, si quieres, un directorio de trabajo (`workspacePath`) |
| `dsh_status` | Devuelve el estado y la duración de la sesión |
| `dsh_cancel` | Cancela una sesión en curso |

## Requisitos

- La CLI de DeepSeek Harness (DSH) instalada y lista para usar: el comando `dsh acp` tiene que funcionar.
- Si `dsh` no está en el PATH, pon su ruta en `DSH_PATH`.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `dsh.enabled` | `true` | Activar el adaptador de DeepSeek Harness (DSH) |

El paquete declara este ajuste y OMPv1 lo muestra en su interfaz, pero el código todavía no lo lee: cambiarlo no apaga nada.

## Límites y advertencias

- El agente depende de una conexión stdio activa: si cierras OMP, también se detiene. Para tareas de fondo o CI/CD, mira las [alternativas a ACP](harness.md#acp-necesita-una-conexión-activa).
- Ninguna herramienta de OMP responde las solicitudes de permiso del agente. Configura los permisos en la propia CLI.
- `dsh_status` no devuelve el texto de la respuesta del agente. Los cambios los verás en el directorio de trabajo.
- El adaptador no cuenta los tokens: en `dsh_status` siempre salen en 0.

DSH también tiene un modo headless: `dsh --profile headless "job" --json`. Para usar los modelos de DeepSeek desde tu propio código, mira [deepseek](deepseek.md).

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/dsh/)
