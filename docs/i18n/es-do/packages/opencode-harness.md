# @omp-provider-capabilities/opencode-harness

Pone a OpenCode a trabajar como agente externo desde OMPv1, con el `@opencode/sdk` oficial.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/opencode-harness
cd ~/.omp/plugins
npm install @opencode/sdk
```

El SDK tiene que quedar dentro de `~/.omp/plugins`; si lo instalas en otro directorio, el plugin no lo encuentra.

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `opencode_spawn` | Inicia una sesión con una tarea (`task`) y, si quieres, un directorio de trabajo (`workspacePath`) |
| `opencode_status` | Devuelve el estado y la duración de la sesión |
| `opencode_cancel` | Cancela una sesión en curso |

## Requisitos

- El SDK `@opencode/sdk`, que es una dependencia peer opcional. Se instala aparte, con los comandos de arriba.
- La CLI de OpenCode instalada y con la sesión iniciada.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `opencodeHarness.enabled` | `true` | Activar el adaptador de OpenCode |

El paquete declara este ajuste y OMPv1 lo muestra en su interfaz, pero el código todavía no lo lee: cambiarlo no apaga nada.

## Límites y advertencias

- El modelo se elige en la configuración de OpenCode; la herramienta no lo recibe.
- El adaptador no cuenta los tokens: en `opencode_status` siempre salen en 0.
- Ninguna herramienta de OMP responde las solicitudes de permiso del agente. Configura los permisos en OpenCode.
- `opencode_status` no devuelve el texto de la respuesta del agente. Los cambios los verás en el directorio de trabajo.
- Las sesiones viven en la memoria de OMP: cuando lo cierras, se terminan.

OpenCode también tiene modo servidor (`opencode serve`) e interfaz web (`opencode web`), que se usan aparte de este paquete.

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/opencode-harness/)
