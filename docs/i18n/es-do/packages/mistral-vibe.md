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
| `mistral_vibe_status` | Devuelve el estado y, cuando la sesión termina, la respuesta o el error |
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

Con `mistral-vibe.enabled` en `false` no se registran las herramientas del paquete. Para apagarlo, usa `omp plugin config set @omp-provider-capabilities/mistral-vibe mistral-vibe.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {mistral-vibe: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Límites y advertencias

- El agente depende de una conexión stdio activa: si cierras OMP, también se detiene. Para tareas de fondo o CI/CD, mira las [alternativas a ACP](harness.md#acp-necesita-una-conexión-activa).
- Las herramientas rechazan automáticamente los permisos que pida el agente, porque nadie puede responderlos, y `mistral_vibe_status` los lista en `declinedPermissions`. Si el agente los necesita, dáselos antes en la propia CLI.
- `mistral_vibe_status` te devuelve la respuesta del agente en `output` cuando termina, o el error en `error`. Si falla a medio camino, `output` puede estar incompleto.
- Los tokens solo salen si el agente los informa; si no, verás 0.

Más detalles en la documentación de Mistral: [Vibe en otros IDE](https://docs.mistral.ai/vibe/code/use-vibe-in-other-ides) y [configuración de ACP](https://github.com/mistralai/mistral-vibe/blob/main/docs/acp-setup.md). Para el batch y las herramientas integradas de Mistral, mira [mistral](mistral.md).

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/mistral-vibe/)
