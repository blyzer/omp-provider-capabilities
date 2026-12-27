# OMP Provider Capabilities

**Agentes externos** do OMP para o OMPv1: harnesses baseados nos SDKs e no ACP dos fabricantes, APIs de **batch** dos provedores e **ferramentas de servidor** dos fabricantes (Advisor Tool da Anthropic, ferramentas hospedadas da OpenAI, xAI e Mistral, entre outras). O projeto dá preferência ao que já é nativo do OMPv1 (Watchdog Advisor, web_search, autenticação, catálogo, Antigravity e cache de prompt do chat). A decisão é tomada **caso a caso, para cada provedor**, em [`docs/research/provider-capabilities/19-native-first-cutover.md`](../../research/provider-capabilities/19-native-first-cutover.md).

**31 pacotes no repositório** · **20 extensões instaláveis promovidas** · **bibliotecas core + harness** · **testes com `bun test`**

## Pacotes

### Infraestrutura principal

| Pacote | Descrição |
|---|---|
| [`@omp-provider-capabilities/core`](packages/core.md) | Infraestrutura compartilhada: máquina de estados de batch, persistência, elegibilidade, registro de capacidades, SDK oficial do MCP e descoberta automática de configurações |
| [`@omp-provider-capabilities/harness`](packages/harness.md) | Infraestrutura compartilhada dos harnesses: contrato de driver, tipos, gerenciamento de sessões, cliente do protocolo ACP e transporte JSON-RPC |

### Pacotes de provedores (17)

| Pacote | Descrição |
|---|---|
| [`@omp-provider-capabilities/anthropic`](packages/anthropic.md) | Anthropic: batch, Advisor Tool / Tool Search / Programmatic Tools (HTTP direto), wrapper de Agent SDK |
| [`@omp-provider-capabilities/openai`](packages/openai.md) | OpenAI: API de batch, ferramentas do lado do servidor, wrapper de Agent SDK |
| [`@omp-provider-capabilities/xai`](packages/xai.md) | xAI: API de batch, ferramentas agênticas, wrapper de Agent SDK |
| [`@omp-provider-capabilities/openrouter`](packages/openrouter.md) | OpenRouter: API de batch, ferramentas de servidor, wrapper de Agent SDK |
| [`@omp-provider-capabilities/qwen`](packages/qwen.md) | Qwen/Alibaba: API de batch (compatível com OpenAI), wrapper de Agent SDK |
| [`@omp-provider-capabilities/together`](packages/together.md) | Together AI: API de batch (compatível com OpenAI), wrapper de Agent SDK |
| [`@omp-provider-capabilities/mistral`](packages/mistral.md) | Mistral: API de batch, Agents API, wrapper de Agent SDK |
| [`@omp-provider-capabilities/cloudflare`](packages/cloudflare.md) | Cloudflare Workers AI: batch assíncrono (baseado em fila), wrapper de Agent SDK |
| [`@omp-provider-capabilities/anonymous-providers`](packages/anonymous-providers.md) | Modelos gratuitos que não exigem conta (modelos gratuitos da Kilo, AI Horde). Cada um fica desligado até você ativá-lo |
| [`google`](packages/google.md) … [`junie`](packages/junie.md) | **Não promovidos**: o OMPv1 já tem catálogo e streaming para eles; veja o [documento native-first](../../research/provider-capabilities/19-native-first-cutover.md) |

### Adaptadores de harness (12)

Cada adaptador de harness pode ser instalado separadamente e registra suas ferramentas OMP de forma automática. Instale só o que você precisa.

Todo pacote de harness promovido registra três ferramentas OMP:
- **`*_spawn`** — Inicia uma nova sessão
- **`*_status`** — Consulta o estado da sessão e devolve a resposta do agente quando termina
- **`*_cancel`** — Cancela uma sessão em execução

| Pacote | SDK/Protocolo | Ferramentas OMP |
|---|---|---|
| [`@omp-provider-capabilities/claude-code`](packages/claude-code.md) | `@anthropic-ai/claude-agent-sdk` | `claude_code_spawn`, `claude_code_status`, `claude_code_cancel` |
| [`@omp-provider-capabilities/codex`](packages/codex.md) | `@openai/codex-sdk` | `codex_spawn`, `codex_status`, `codex_cancel` |
| [`@omp-provider-capabilities/google-adk`](packages/google-adk.md) | `@google/adk` | `google_adk_spawn`, `google_adk_status`, `google_adk_cancel` |
| [`@omp-provider-capabilities/copilot`](packages/copilot.md) | `@microsoft/copilot-sdk` | `copilot_spawn`, `copilot_status`, `copilot_cancel` |
| [`@omp-provider-capabilities/muse-code-harness`](packages/muse-code-harness.md) | `@muse-code/sdk` (MSP) | `muse_code_spawn`, `muse_code_status`, `muse_code_cancel` |
| [`@omp-provider-capabilities/opencode-harness`](packages/opencode-harness.md) | `@opencode/sdk` | `opencode_spawn`, `opencode_status`, `opencode_cancel` |
| [`@omp-provider-capabilities/grok-build`](packages/grok-build.md) | Cliente ACP compartilhado | `grok_build_spawn`, `grok_build_status`, `grok_build_cancel` |
| [`@omp-provider-capabilities/dsh`](packages/dsh.md) | Cliente ACP compartilhado | `dsh_spawn`, `dsh_status`, `dsh_cancel` |
| [`@omp-provider-capabilities/kimi-code`](packages/kimi-code.md) | Cliente ACP compartilhado | `kimi_code_spawn`, `kimi_code_status`, `kimi_code_cancel` |
| [`@omp-provider-capabilities/kiro-harness`](packages/kiro-harness.md) | Cliente ACP compartilhado | `kiro_spawn`, `kiro_status`, `kiro_cancel` |
| [`@omp-provider-capabilities/kilo-code`](packages/kilo-code.md) | Cliente ACP compartilhado | `kilo_code_spawn`, `kilo_code_status`, `kilo_code_cancel` |
| [`@omp-provider-capabilities/mistral-vibe`](packages/mistral-vibe.md) | `vibe-acp` (Mistral Vibe) | `mistral_vibe_spawn`, `mistral_vibe_status`, `mistral_vibe_cancel` |

O Antigravity não tem pacote aqui: o OMPv1 já oferece suporte nativo a ele.

## Instalação no OMPv1

Cada pacote é uma extensão independente do OMPv1. Instale só o que você precisa:

```bash
# Instalar um pacote de provedor (APIs de batch + ferramentas do lado do servidor)
omp plugin install @omp-provider-capabilities/anthropic

# Instalar um adaptador de harness (pacote independente)
omp plugin install @omp-provider-capabilities/claude-code

# Instalar pelo catálogo de marketplace no GitHub
omp plugin marketplace add blyzer/omp-provider-capabilities
omp plugin install anthropic@omp-provider-capabilities

# Vincular um checkout local
omp plugin link /path/to/omp-provider-capabilities/packages/anthropic

# Ou criar links simbólicos de todos os pacotes instaláveis, para desenvolvimento local
bash scripts/install.sh user

# Carregar a partir do código-fonte (uma única execução)
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

`core` e `harness` são **bibliotecas** (não têm factory de extensão). Instale os pacotes de provedor ou de adaptador, que já dependem delas.

### Como o OMPv1 detecta a extensão

O OMPv1 examina os diretórios de extensões em busca de:
1. `package.json` com o manifesto `omp.extensions` → usa as entradas declaradas
2. `index.ts` ou `index.js` → carrega como ponto de entrada

Cada pacote em `packages/` é uma extensão independente, que o OMP carrega separadamente.

### Verificar a instalação

Depois de instalar, confirme que a extensão foi carregada:

```
/extensions
```

Devem aparecer entradas dos pacotes `omp-provider-capabilities`.

## Requisitos do sistema

- **OMPv1** — A extensão roda dentro do runtime de extensões do OMPv1
- **Node.js 20+** ou **Bun** — Para desenvolvimento e build
- **TypeScript 5.6+** — Para checagem de tipos

## Principais recursos

### Execução em batch

Envie trabalhos às APIs de batch dos provedores, acompanhe o andamento e colete os resultados (com até 50% de redução de custo):

| Provedor | Pacote | Desconto | Protocolo |
|---|---|---|---|
| Anthropic | `anthropic` | 50% | Message Batches API |
| OpenAI | `openai` | 50% | Batch API |
| xAI | `xai` | 20% | Arquivo JSONL, API de batch da xAI |
| OpenRouter | `openrouter` | Normalmente 50% | Requisições inline, API de batch do OpenRouter |
| Qwen | `qwen` | 50% | Batch compatível com OpenAI |
| Together AI | `together` | Nenhum para modelos de chat | Arquivo JSONL, API de batch da Together |
| Mistral | `mistral` | 50% | Arquivo JSONL, API de jobs de batch |
| Cloudflare | `cloudflare` | N/A | Assíncrono, baseado em fila |

Cada pacote registra duas ferramentas:

- `<provider>_batch_submit` envia as requisições e devolve um id de job. Todos os provedores, exceto Anthropic e xAI, executam um único modelo por batch.
- `<provider>_batch_job` recebe uma `action`: `list`, `status`, `results` ou `cancel`. Batches cancelados ou expirados mantêm os resultados parciais quando o provedor os devolve; o OpenRouter não devolve nenhum para um batch cancelado, a menos que ele tenha sido executado pela OpenAI.

Os jobs, incluindo prompts e resultados, são salvos em `.batch-store.json` no diretório de trabalho. Mantenha esse arquivo fora do controle de versão.

Todos os clientes de batch compartilham a mesma máquina de estados, a persistência durável em JSON e o avaliador de elegibilidade do `core`.

### Harnesses com SDK do fabricante / ACP

Os adaptadores de harness encapsulam **SDKs oficiais dos fabricantes ou CLIs com ACP**. Eles não substituem os provedores de chat do OMPv1.

| Fabricante | Interface oficial | Pacote de harness |
|---|---|---|
| Anthropic | `@anthropic-ai/claude-agent-sdk` | `@omp-provider-capabilities/claude-code` |
| OpenAI Codex | `@openai/codex-sdk` | `@omp-provider-capabilities/codex` |
| Google ADK | `@google/adk` | `@omp-provider-capabilities/google-adk` |
| Microsoft | `@microsoft/copilot-sdk` | `@omp-provider-capabilities/copilot` |
| Meta Muse | `@muse-code/sdk` | `@omp-provider-capabilities/muse-code-harness` |
| OpenCode | `@opencode/sdk` | `@omp-provider-capabilities/opencode-harness` |
| xAI / DeepSeek / Kimi / Kiro / Kilo / Mistral Vibe | CLI ACP do fabricante | `grok-build`, `dsh`, `kimi-code`, `kiro-harness`, `kilo-code`, `mistral-vibe` |
| Google Antigravity | **Nativo do OMPv1** (fora deste repositório) | — |

Quando aplicável, os SDKs são dependências peer opcionais.

### Adaptadores do protocolo ACP

O pacote `harness` fornece um cliente ACP (Agent Client Protocol) compartilhado. Cada harness baseado em ACP é um pacote separado:

| Pacote de harness | Comando | Protocolo |
|---|---|---|
| `@omp-provider-capabilities/grok-build` | `grok agent stdio` | ACP (stdio) |
| `@omp-provider-capabilities/dsh` | `dsh acp` | ACP (stdio) |
| `@omp-provider-capabilities/kimi-code` | `kimi acp` | ACP (stdio) |
| `@omp-provider-capabilities/kiro-harness` | `kiro-cli acp` | ACP (stdio) |
| `@omp-provider-capabilities/kilo-code` | `kilo acp` | ACP (stdio) |
| `@omp-provider-capabilities/mistral-vibe` | `vibe-acp` | ACP (stdio) |

O ACP exige uma conexão stdio ativa: ele serve para integração com IDEs e ferramentas, não para execução desacoplada. Veja as alternativas em modo headless na [página do `harness`](packages/harness.md).

### SDK oficial do MCP

O pacote `core` usa o `@modelcontextprotocol/sdk` oficial (v1.32.2) com transportes stdio, SSE e HTTP, além da segurança de tipos do Zod.

### Descoberta automática de configurações

A maioria dos pacotes declara `omp.settings` no `package.json`. A interface de configurações de plugins do OMPv1 (⌘,) exibe essas opções automaticamente. O `settings-registry.ts` do core oferece acesso programático para comandos de barra e configuração entre pacotes. Definir `*.enabled` como `false` remove as ferramentas correspondentes na próxima vez que o OMP iniciar. A ordem de prioridade é: variáveis de ambiente `OMP_PROVIDER_CAPABILITIES_<PACOTE>_<OPÇÃO>`, o `.omp/plugin-overrides.json` do projeto, as configurações de plugins do OMP e `ompProviderCapabilities.<pacote>` no `config.yml`. `batch.enabled` e `harness.enabled`, diretamente sob `ompProviderCapabilities`, desativam todos os pacotes desse tipo. `anonymous.<name>.enabled` não aparece nessa interface: defina-a no `config.yml` ou com uma variável de ambiente.

### Loops de agente para o seu próprio código

Os pacotes de provedores exportam classes como `DeepSeekAgentSDK`, que executam um loop de vários turnos com chamadas de ferramentas. As chamadas, os resultados e o raciocínio voltam ao provedor no formato dele, e `result.history` pode ser passado para a próxima execução, inclusive com outro provedor. Kiro, Junie e Devin não têm API de chat pública, então as classes deles informam que estão indisponíveis.

## Cobertura por provedor

| Provedor | Pacote de provedor | Batch | Ferramentas de servidor | Agent SDK | Pacote de harness |
|---|---|---|---|---|---|
| Anthropic | `anthropic` | ✓ | Advisor Tool, Tool Search, Programmatic Tools (Watchdog = nativo do OMP) | harness | `claude-code` |
| OpenAI | `openai` | ✓ | Code Interpreter / File Search | harness | `codex` |
| xAI | `xai` | ✓ | Agênticas (exceto busca) | harness | `grok-build` |
| OpenRouter | `openrouter` | ✓ | foco em batch | — | — |
| Qwen | `qwen` | ✓ | — | — | — |
| Together AI | `together` | ✓ | — | — | — |
| Mistral | `mistral` | ✓ | Agents API | — | — |
| Cloudflare | `cloudflare` | ✓ assíncrono | — | — | — |
| Microsoft | — | — | — | harness | `copilot` |
| Meta Muse | — | — | — | harness | `muse-code-harness` |
| OpenCode | — | — | — | harness | `opencode-harness` |
| DeepSeek DSH | — | — | — | ACP | `dsh` |
| Kimi Code | — | — | — | ACP | `kimi-code` |
| Kiro | — | — | — | ACP | `kiro-harness` |
| Kilo Code | — | — | — | ACP | `kilo-code` |
| Mistral Vibe | — | — | — | ACP (`vibe-acp`) | `mistral-vibe` |
| Google ADK | — | — | — | harness | `google-adk` |
| Google Antigravity | — | — | — | **nativo do OMP** | — |

## Testes

```bash
bun install
bun test
```

Os testes rodam sem credenciais reais de API (`bun test`).

| Arquivo de teste | Cobertura |
|---|---|
| `packages/core/tests/*.test.ts` | Máquina de estados de batch, persistência, elegibilidade, capacidades |
| `packages/harness/tests/harness.test.ts` | Contrato de driver, tipos, gerenciador de sessões |
| `packages/harness/tests/protocol/acp.test.ts` | Cliente do protocolo ACP, transporte JSON-RPC |
| `packages/claude-code/tests/*.test.ts` | Adaptador de harness do Claude Code |
| `packages/codex/tests/*.test.ts` | Harness do Codex (`@openai/codex-sdk`) |
| `packages/google-adk/tests/*.test.ts` | Harness do Google ADK |
| `tests/agent-loops.test.ts` | Chamadas de ferramentas e resultados devolvidos pelos agentes de HTTP direto |
| `tests/anonymous-providers*.test.ts` | Provedores opcionais que não exigem conta |
| `packages/muse-code-harness/tests/*.test.ts` | Adaptador de harness do Muse Code |
| `packages/grok-build/tests/*.test.ts` | Adaptador ACP do Grok Build |
| `packages/copilot/tests/*.test.ts` | Adaptador de harness do Copilot |

## Documentação

- [Matriz de capacidades](../../research/provider-capabilities/CAPABILITY_MATRIX.md) — Análise completa das capacidades dos provedores
- [Arquitetura modular](../../research/provider-capabilities/MODULAR_ARCHITECTURE.md) — Estrutura e design dos pacotes
- [Guia de instalação](INSTALLATION.md) — Instruções detalhadas de instalação
- [Documentação i18n](../README.md) — Documentos traduzidos para espanhol (es, es-do), português (pt, pt-br), chinês (zh), japonês (ja), coreano (ko), alemão (de) e turco (tr)

## Como contribuir

Veja [CONTRIBUTING.md](../../../CONTRIBUTING.md) (em inglês). Relate problemas de segurança [em particular](../../../SECURITY.md), não em uma issue.

## Licença

[MIT](../../../LICENSE)
