# @omp-provider-capabilities/mistral-vibe

Pone a Mistral Vibe a trabajar como agente externo desde OMPv1. Lo ejecuta con `vibe-acp` y se comunica con él por ACP, mediante el cliente que trae [harness](harness.md).

## Instalación

```sh
omp plugin install @omp-provider-capabilities/mistral-vibe
```

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `mistral_vibe_spawn` | Inicia una sesión con una tarea (`task`) y, si quieres, un directorio de trabajo (`workspacePath`) |
| `mistral_vibe_status` | Devuelve el estado y la duración de la sesión |
| `mistral_vibe_cancel` | Cancela una sesión en curso |

## Requisitos

La CLI de Vibe, que trae `vibe` y `vibe-acp`:

```sh
curl -LsSf https://mistral.ai/vibe/install.sh | bash
command -v vibe-acp
```

- Ejecuta `vibe` una vez para iniciar sesión, por el navegador o con una clave de API.
- Si `vibe-acp` no está en el PATH, pon su ruta en `MISTRAL_VIBE_ACP_PATH` o en `VIBE_ACP_PATH`.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `mistral-vibe.enabled` | `true` | Activar el adaptador de Mistral Vibe |

El paquete declara este ajuste y OMPv1 lo muestra en su interfaz, pero el código todavía no lo lee: cambiarlo no apaga nada.

## Límites y advertencias

- El agente depende de una conexión stdio activa: si cierras OMP, también se detiene. Para tareas de fondo o CI/CD, mira las [alternativas a ACP](harness.md#acp-necesita-una-conexión-activa).
- Ninguna herramienta de OMP responde las solicitudes de permiso del agente. Configura los permisos en la propia CLI.
- `mistral_vibe_status` no devuelve el texto de la respuesta del agente. Los cambios los verás en el directorio de trabajo.
- El adaptador no cuenta los tokens: en `mistral_vibe_status` siempre salen en 0.

Más detalles en la documentación de Mistral: [Vibe en otros IDE](https://docs.mistral.ai/vibe/code/use-vibe-in-other-ides) y [configuración de ACP](https://github.com/mistralai/mistral-vibe/blob/main/docs/acp-setup.md). Para el batch y las herramientas integradas de Mistral, mira [mistral](mistral.md).

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/mistral-vibe/)
