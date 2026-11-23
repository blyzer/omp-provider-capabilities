# @omp-provider-capabilities/core

Infraestrutura compartilhada para capacidades de provedores do OMP.

## Recursos

- **Execução em Lote**: Máquina de estados, persistência, avaliação de elegibilidade, cliente compatível com OpenAI
- **Resolução de Credenciais**: Adaptadores de credenciais plugáveis (variáveis de ambiente, credenciais armazenadas do OMP, macOS Keychain)
- **Registro de Capacidades**: Metadados de capacidades do provedor e descoberta
- **Protocolo A2A**: Delegação cruzada entre provedores (Linux Foundation Agent-to-Agent v1.0)
- **ACP**: Protocolo de Cliente de Agente para comunicação IDE-agente (JSON-RPC 2.0)
- **MCP**: Cliente de Protocolo de Contexto de Modelo para compartilhamento de ferramentas entre agentes
- **Agent SDK**: Wrapper unificado para frameworks nativos de agentes do provedor
- **Recursos Beta**: Gerenciamento de configuração beta do provedor

## Instalação

Instalar via gerenciador de plugins do OMP:

```sh
omp plugin install @omp-provider-capabilities/core
```

Instalar do GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/core
```

Linkar um checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/core
```

Carregar a fonte da extensão para uma invocação:

```sh
omp -e /path/to/omp-provider-capabilities/packages/core/src/index.ts
```

## Licença

MIT

