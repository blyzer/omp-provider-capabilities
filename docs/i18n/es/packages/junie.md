# @omp-provider-capabilities/junie

Metadatos y utilidades de JetBrains Junie: proveedores compatibles con claves propias (BYOK) y configuración para alojar los modelos Mellum. No agrega modelos al chat, porque OMPv1 ya incluye Junie de forma nativa. Tampoco está en el marketplace ni lo instala `scripts/install.sh`.

## Herramienta

| Herramienta | Función |
|---|---|
| `junie_capabilities` | Devuelve en JSON las capacidades de Junie (BYOK, Mellum, MCP y ACP) |

## Qué exporta

- `getJunieCapabilities()`: los mismos datos que la herramienta. Incluye los proveedores BYOK: Anthropic, OpenAI, Google, xAI, OpenRouter, GitHub Copilot, LiteLLM, Ollama y LM Studio.
- `MELLUM_MODELS`, `isMellumModel()` y `getMellumHostingConfig()`: modelos Mellum y comandos para alojarlos con Ollama o vLLM, con el repositorio de Hugging Face y la VRAM necesaria.
- `JUNIE_ENV_VARS` y `getJunieAuthUrl()`: nombres de las variables de entorno de Junie y direcciones para autenticarse.
- `JunieAgentSDK`: Junie no tiene una API de chat pública, así que `isAvailable()` devuelve `false` y `run()` responde con un error que lo explica.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/junie
```

## Configuración

El paquete no necesita claves. Las variables de `JUNIE_ENV_VARS`, como `JUNIE_API_KEY` o `JUNIE_MODEL`, las usa Junie y no esta extensión.

El manifiesto declara el ajuste `agentSdk.enabled` (activado por defecto), pero la extensión todavía no lo consulta: cambiarlo no desactiva nada.

## Más información

- [README del paquete (en inglés)](../../../../packages/junie/README.md)
- [Índice en español](../INDEX.md)
