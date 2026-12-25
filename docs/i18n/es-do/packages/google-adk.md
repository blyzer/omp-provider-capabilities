# @omp-provider-capabilities/google-adk

Le hace preguntas a un modelo Gemini por medio del Agent Development Kit de Google (`@google/adk`), de fondo, y te trae la respuesta. No es Google Antigravity, que OMPv1 soporta de forma nativa.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/google-adk
```

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `google_adk_spawn` | Inicia una sesión con una tarea (`task`) y, si quieres, el id de un modelo Gemini (`model`) |
| `google_adk_status` | Devuelve el estado y, cuando la sesión termina, la respuesta o el error |
| `google_adk_cancel` | Cancela una sesión en curso |

## Configuración

Al instalar el paquete también se instala `@google/adk`, que corre en un proceso aparte para que otras extensiones no interfieran. Define una de estas variables: `GOOGLE_GENAI_API_KEY`, `GOOGLE_API_KEY` o `GEMINI_API_KEY`.

Si no indicas un modelo, se usa `gemini-flash-latest`.

Con `googleAdk.enabled` en `false` no se registran las herramientas del paquete. Para apagarlo, usa `omp plugin config set @omp-provider-capabilities/google-adk googleAdk.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, pon `ompProviderCapabilities: {google-adk: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Límites y advertencias

- **Solo maneja texto.** El agente no tiene herramientas: no puede leer archivos, cambiar código ni ejecutar comandos. Pon en la tarea todo lo que necesite saber.
- Puedes tener varias sesiones a la vez y cancelar cada una por separado.
- Las sesiones viven en la memoria de OMP: cuando lo cierras, se terminan.

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/google-adk/)
