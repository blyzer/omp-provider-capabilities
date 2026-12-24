# @omp-provider-capabilities/junie

Información sobre Junie, el agente de programación de JetBrains, y ayudas para alojar por tu cuenta los modelos Mellum. Para usar Junie en OMP no te hace falta, porque OMPv1 ya lo soporta de forma nativa.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/junie
```

## Herramientas de OMP

| Herramienta | Qué hace |
|---|---|
| `junie_capabilities` | Devuelve las capacidades de Junie: claves propias (BYOK), Mellum, MCP y ACP. No recibe parámetros |

## Uso desde código

| Exportación | Qué hace |
|---|---|
| `getJunieCapabilities()` | Devuelve los mismos datos que la herramienta |
| `getMellumHostingConfig(modelId)` | Da el comando de Ollama o vLLM, el repositorio de Hugging Face y la memoria de video que necesita un modelo Mellum |
| `isMellumModel(modelId)` y `MELLUM_MODELS` | Sirven para reconocer los modelos Mellum |
| `JUNIE_ENV_VARS` | Nombres de las variables que usa Junie, como `JUNIE_API_KEY` y `JUNIE_MODEL` |

Con BYOK, Junie trabaja con tus propias claves de Anthropic, OpenAI, Google, xAI, OpenRouter y GitHub Copilot, o con LiteLLM, Ollama y LM Studio.

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `agentSdk.enabled` | `true` | Activar el wrapper de Agent SDK |

El paquete declara este ajuste y OMPv1 lo muestra en su interfaz, pero el código todavía no lo lee: cambiarlo no apaga nada.

## Límites y advertencias

- Junie no tiene una API pública de chat, así que `JunieAgentSDK` no está disponible y devuelve un error que lo explica.
- Este paquete no lee las variables de Junie; solo te da sus nombres.
- Este paquete no está en el catálogo del marketplace ni lo instala `scripts/install.sh`.

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/junie/)
