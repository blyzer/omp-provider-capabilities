# @omp-provider-capabilities/core

Biblioteca com a infraestrutura compartilhada pelos pacotes deste repositório. Não é uma extensão do OMPv1 e não registra ferramentas por conta própria.

## Instalação

Os pacotes que dependem do `core` já o instalam. Para usá-lo no seu código:

```sh
npm install @omp-provider-capabilities/core
```

## Principais exportações

| Área | Exportações |
|---|---|
| Batch | `BatchClient`, `OpenAICompatibleBatchClient`, `BatchStore`, `BatchEligibility`, `registerBatchTools` |
| Loops de agente | `runAgentLoop`, `runChatCompletionsAgent`, `runResponsesAgent`, `AgentSDKRegistry` |
| Credenciais | `CredentialResolver`, que verifica se há uma chave utilizável para batch |
| Capacidades | `CapabilityRegistry`, `BetaFeatureRegistry` |
| MCP | Reexporta o `@modelcontextprotocol/sdk` oficial, com `createMCPServer` e `createStdioMCPServer` |
| Configurações | `getSettings`, `writeSettings`, `discoverPackages`, `getAllSettings` |
| Provedores em tabela | `createTableRegistrar`, usado por [anonymous-providers](anonymous-providers.md) |

## Configuração

`getSettings()` combina os valores padrão, a seção `ompProviderCapabilities` de `~/.omp/agent/config.yml` e as variáveis de ambiente com o prefixo `OMP_PROVIDER_CAPABILITIES_`. As variáveis têm prioridade sobre o arquivo.

A opção `ui.language` (`en`, `es`, `zh` ou `pt`; padrão `en`) só muda o valor mostrado no resumo das configurações; o texto continua em inglês. Ela é lida apenas do `config.yml`: variáveis de ambiente não a alteram.

## Limites e avisos

- `BatchStore` grava os jobs, com prompts e resultados, em `.batch-store.json` no diretório de trabalho. Não versione esse arquivo.
- `writeSettings()` preserva as outras seções do `config.yml`, mas não os comentários.
- Autenticação, isolamento e gerenciamento de sessões continuam sendo do OMPv1.

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/core/)
