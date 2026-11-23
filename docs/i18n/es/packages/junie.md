# @omp-provider-capabilities/junie

Características del proveedor JetBrains Junie para OMP: soporte BYOK, modelos auto-alojados, integración MCP y protocolo ACP.

## Características

- **Soporte BYOK**: Trae tu propia clave para 9 proveedores (Anthropic, OpenAI, Google, xAI, OpenRouter, GitHub Copilot, LiteLLM, Ollama, LM Studio)
- **Alojamiento de Modelos Mellum**: Configuración de modelos auto-alojados (Ollama, vLLM, Hugging Face)
- **Integración MCP**: Protocolo de Contexto de Modelo para compartir herramientas
- **Herramientas de Depuración IDE**: Integración nativa IDE con capacidades de depuración
- **Protocolo ACP**: Mantenidor co-líder del Protocolo de Cliente de Agente

## Instalación

Instalar vía el gestor de plugins de OMP:

```sh
omp plugin install @omp-provider-capabilities/junie
```

Instalar desde GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/junie
```

Enlazar un checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/junie
```

Cargar la fuente de la extensión para una invocación:

```sh
omp -e /path/to/omp-provider-capabilities/packages/junie/src/index.ts
```

## Licencia

MIT

