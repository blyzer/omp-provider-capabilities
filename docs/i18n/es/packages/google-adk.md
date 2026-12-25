# @omp-provider-capabilities/google-adk

Consulta un modelo Gemini en segundo plano desde OMPv1, mediante el Agent Development Kit oficial de Google (`@google/adk`). No es Google Antigravity, que OMPv1 admite de forma nativa.

## Herramientas

| Herramienta | Función |
|---|---|
| `google_adk_spawn` | Inicia una sesión con la tarea indicada en `task` y, opcionalmente, un id de modelo Gemini en `model` |
| `google_adk_status` | Consulta el estado; cuando la sesión termina, incluye la respuesta o el error |
| `google_adk_cancel` | Cancela una sesión en curso |

Puedes tener varias sesiones a la vez y cancelar cada una por separado.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/google-adk
```

Este comando también instala `@google/adk`, que se ejecuta en un proceso aparte para que otras extensiones no interfieran.

## Configuración

Define una de estas variables: `GOOGLE_GENAI_API_KEY`, `GOOGLE_API_KEY` o `GEMINI_API_KEY`.

Con `googleAdk.enabled` en `false` no se registran las herramientas del paquete. Para desactivarlo, usa `omp plugin config set @omp-provider-capabilities/google-adk googleAdk.enabled false` o la pantalla de ajustes de plugins, y reinicia OMP. Si instalaste con `scripts/install.sh`, define `ompProviderCapabilities: {google-adk: {enabled: false}}` en `~/.omp/agent/config.yml`.

## Limitaciones

- **Solo texto**: el agente no tiene herramientas. No puede leer archivos, modificar código ni ejecutar comandos.
- El modelo solo ve el texto de `task`, así que incluye en él todo el contexto necesario.

## Más información

- [README del paquete (en inglés)](../../../../packages/google-adk/README.md)
- [Índice en español](../INDEX.md)
