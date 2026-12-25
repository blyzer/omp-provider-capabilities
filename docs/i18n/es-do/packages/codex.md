# @omp-provider-capabilities/codex

Pone a OpenAI Codex a trabajar como agente externo desde OMPv1, con el `@openai/codex-sdk` oficial. No es otro proveedor de chat: para eso siguen estando los modelos `openai-codex-*` nativos.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/codex
cd ~/.omp/plugins
npm install @openai/codex-sdk
```

El SDK tiene que quedar dentro de `~/.omp/plugins`; si lo instalas en otro directorio, el plugin no lo encuentra.

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `codex_spawn` | Inicia una sesión con una tarea (`task`) y, si quieres, un directorio de trabajo (`workspacePath`) y un modelo (`model`) |
| `codex_status` | Devuelve el estado y, cuando la sesión termina, la respuesta o el error |
| `codex_cancel` | Cancela una sesión en curso |

## Requisitos

- El SDK `@openai/codex-sdk`, que es una dependencia peer opcional. Se instala aparte, con los comandos de arriba.
- Una sesión iniciada en la CLI de Codex o con ChatGPT, o bien una clave en `OPENAI_API_KEY` o `CODEX_API_KEY`.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `codex.enabled` | `true` | Activar el adaptador de Codex |

Con `codex.enabled` en `false` no se registran las herramientas del paquete. Para apagarlo, usa `omp plugin config set @omp-provider-capabilities/codex codex.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {codex: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Límites y advertencias

- Codex trabaja aunque el directorio no sea un repositorio de Git, así que asegúrate de poder deshacer los cambios.
- Ninguna herramienta de OMP responde las solicitudes de permiso del agente. Configura los permisos en Codex.
- `codex_status` te devuelve la respuesta del agente en `output` cuando termina, o el error en `error`. Si falla a medio camino, `output` puede estar incompleto.
- Las sesiones viven en la memoria de OMP: cuando lo cierras, se terminan.

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/codex/)
