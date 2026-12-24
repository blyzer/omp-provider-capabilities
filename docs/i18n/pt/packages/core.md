# @omp-provider-capabilities/core

Biblioteca partilhada pelos restantes pacotes. Reúne o que o OMPv1 não oferece de origem; a autenticação, o isolamento e a gestão de sessões continuam a cargo do OMPv1. Não é uma extensão: não regista ferramentas e, em regra, chega como dependência de outro pacote.

## O que exporta

| Área | Principais exportações |
|---|---|
| Batch | `BatchClient`, `OpenAICompatibleBatchClient`, `BatchStore`, `BatchEligibility`, `registerBatchTools` |
| Credenciais | `CredentialResolver`, que verifica nas variáveis de ambiente se há uma chave utilizável em batch |
| Capacidades | `CapabilityRegistry` e `BetaFeatureRegistry` |
| Ciclos de agente | `AgentSDKRegistry`, `runAgentLoop`, `runChatCompletionsAgent`, `runResponsesAgent` |
| MCP | Reexporta o `@modelcontextprotocol/sdk` oficial e acrescenta `createMCPServer` e `createStdioMCPServer` |
| Definições | `getSettings`, `writeSettings`, `discoverPackages`, `getAllSettings`, `setSettingValue` |

## Definições

`getSettings` lê a chave `ompProviderCapabilities` de `~/.omp/agent/config.yml`. As variáveis de ambiente com o prefixo `OMP_PROVIDER_CAPABILITIES_` têm prioridade sobre o ficheiro. Se `PI_CODING_AGENT_DIR` estiver definida, o `config.yml` é procurado nesse diretório.

`ui.language` (`en` por omissão, `es`, `zh` ou `pt`) só altera o valor mostrado no resumo das definições; o texto continua em inglês. É lida apenas do `config.yml`: as variáveis de ambiente não a alteram.

## Instalação

Os pacotes que precisam desta biblioteca já a instalam. Para a usar no seu próprio código:

```sh
npm install @omp-provider-capabilities/core
```

## A ter em conta

- Os clientes de batch guardam os trabalhos, com prompts e resultados, em `.batch-store.json`, no diretório de trabalho. Mantenha esse ficheiro fora do controlo de versões.
- `writeSettings` e `setSettingValue` conservam as outras chaves do `config.yml`, mas os comentários do ficheiro perdem-se.

[README do pacote (em inglês)](../../../../packages/core/README.md) · [Índice](../INDEX.md)
