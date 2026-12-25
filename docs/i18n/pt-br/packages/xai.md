# @omp-provider-capabilities/xai

Acrescenta ao OMPv1 a API de batch da xAI e as ferramentas agênticas da Responses API.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/xai
```

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `xai_batch_submit` | Envia um batch, com 20% de desconto nos modelos listados pela xAI. Aceita modelos diferentes no mesmo batch |
| `xai_batch_job` | Lista os jobs, consulta um deles, lê os resultados ou cancela (`list`, `status`, `results`, `cancel`) |
| `xai_agentic_call` | Faz uma chamada com as ferramentas integradas da xAI e devolve a resposta bruta |

A execução de código vem ligada em `xai_agentic_call`. X Search (`xSearch`), Collections Search (`collectionsSearch`), geração de imagens (`imageGeneration`), MCP remoto (`mcpServers`) e Web Search (`webSearch`) são opcionais. Para buscar na web, prefira o web_search do OMPv1.

## Configuração

Defina `XAI_API_KEY` no ambiente antes de iniciar o OMP. O login feito no OMP não basta para estas ferramentas.

`batch.enabled` controla as ferramentas de batch e `tools.enabled` controla as demais. Para desativá-las, use por exemplo `omp plugin config set @omp-provider-capabilities/xai batch.enabled false` ou a tela de configurações de plugins e reinicie o OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {xai: {batch.enabled: false}}` em `~/.omp/agent/config.yml`.

## Limites e avisos

- Collections Search exige ao menos um id em `collectionIds`.
- A xAI cancela o batch inteiro se uma linha for inválida ou um modelo não for aceito.
- As ferramentas de servidores MCP remotos rodam **sem aprovação**. Informe apenas servidores confiáveis e, se possível, limite-os com `allowedTools`.
- Os jobs, com prompts e resultados, ficam em `.batch-store.json` no diretório de trabalho. Não versione esse arquivo.
- Um batch pode levar até 24 horas. Consulte o andamento de tempos em tempos, sem repetir a chamada em sequência.

## Uso no seu código

`xAIAgentSDK`, em `@omp-provider-capabilities/xai`, executa um loop com chamadas de ferramentas pela Responses API (modelo padrão: `grok-4.6`).

Para controlar o Grok Build como agente externo, instale [grok-build](grok-build.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/xai/)
