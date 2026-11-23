# @omp-provider-capabilities/junie

Recursos do provedor JetBrains Junie para OMP: suporte BYOK, modelos self-hosted, integração MCP e protocolo ACP.

## Recursos

- **Suporte BYOK**: Traga sua própria chave para 9 provedores (Anthropic, OpenAI, Google, xAI, OpenRouter, GitHub Copilot, LiteLLM, Ollama, LM Studio)
- **Hospedagem de Modelos Mellum**: Configuração de modelos self-hosted (Ollama, vLLM, Hugging Face)
- **Integração MCP**: Protocolo de Contexto de Modelo para compartilhamento de ferramentas
- **Ferramentas de Depuração IDE**: Integração nativa IDE com capacidades de depuração
- **Protocolo ACP**: Mantenedor co-líder do Protocolo de Cliente de Agente

## Instalação

Instalar via gerenciador de plugins do OMP:

```sh
omp plugin install @omp-provider-capabilities/junie
```

Instalar do GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/junie
```

Linkar um checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/junie
```

Carregar a fonte da extensão para uma invocação:

```sh
omp -e /path/to/omp-provider-capabilities/packages/junie/src/index.ts
```

## Licença

MIT

