# @omp-provider-capabilities/kilo-code

Pone a Kilo Code a trabajar como agente externo desde OMPv1. Lo ejecuta con `kilo acp` y se comunica con él por ACP, mediante el cliente que trae [harness](harness.md).

## Instalación

```sh
omp plugin install @omp-provider-capabilities/kilo-code
```

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `kilo_code_spawn` | Inicia una sesión con una tarea (`task`) y, si quieres, un directorio de trabajo (`workspacePath`) |
| `kilo_code_status` | Devuelve el estado y la duración de la sesión |
| `kilo_code_cancel` | Cancela una sesión en curso |

## Requisitos

- La CLI de Kilo Code instalada y lista para usar: el comando `kilo acp` tiene que funcionar.
- Si `kilo` no está en el PATH, pon su ruta en `KILO_CODE_PATH`.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `kilo-code.enabled` | `true` | Activar el adaptador de Kilo Code |

El paquete declara este ajuste y OMPv1 lo muestra en su interfaz, pero el código todavía no lo lee: cambiarlo no apaga nada.

## Límites y advertencias

- El agente depende de una conexión stdio activa: si cierras OMP, también se detiene. Para tareas de fondo o CI/CD, mira las [alternativas a ACP](harness.md#acp-necesita-una-conexión-activa).
- Ninguna herramienta de OMP responde las solicitudes de permiso del agente. Configura los permisos en la propia CLI.
- `kilo_code_status` no devuelve el texto de la respuesta del agente. Los cambios los verás en el directorio de trabajo.
- El adaptador no cuenta los tokens: en `kilo_code_status` siempre salen en 0.

Kilo Code también tiene modo servidor (`kilo serve`), conexión a un servidor en marcha (`kilo attach`) y relay remoto (`kilo remote`). Para usar el gateway de Kilo desde tu propio código, mira [kilo](kilo.md).

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/kilo-code/)
