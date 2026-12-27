# OMP Provider Capabilities

**Agentes externos** do OMP para o OMPv1: harnesses sobre os SDK e o ACP dos próprios fabricantes, API de **batch** dos fornecedores e **ferramentas de servidor** dos fabricantes (Advisor Tool da Anthropic, ferramentas alojadas da OpenAI, da xAI e da Mistral, …). Dá preferência ao que o OMPv1 já traz de origem: Watchdog Advisor, web_search, autenticação, catálogo, Antigravity e cache de prompts do chat. A decisão é tomada **caso a caso, para cada fornecedor**, em [`docs/research/provider-capabilities/19-native-first-cutover.md`](../../research/provider-capabilities/19-native-first-cutover.md).

**31 pacotes no repositório** · **20 extensões promovidas e instaláveis** · **bibliotecas core e harness** · **testes com `bun test`**

## Pacotes

### Infraestrutura base

| Pacote | Descrição |
|---|---|
| [`@omp-provider-capabilities/core`](packages/core.md) | Infraestrutura partilhada: máquina de estados dos batches, persistência, elegibilidade, registo de capacidades, SDK oficial de MCP, descoberta automática de definições |
| [`@omp-provider-capabilities/harness`](packages/harness.md) | Infraestrutura partilhada dos harnesses: contrato do driver, tipos, gestão de sessões, cliente do protocolo ACP, transporte JSON-RPC |

### Pacotes de fornecedores (17)

| Pacote | Descrição |
|---|---|
| [`@omp-provider-capabilities/anthropic`](packages/anthropic.md) | Anthropic: batch, Advisor Tool / Tool Search / Programmatic Tools (HTTP direto), wrapper de Agent SDK |
| [`@omp-provider-capabilities/openai`](packages/openai.md) | OpenAI: API de batch, ferramentas do lado do servidor, wrapper de Agent SDK |
| [`@omp-provider-capabilities/xai`](packages/xai.md) | xAI: API de batch, ferramentas agênticas, wrapper de Agent SDK |
| [`@omp-provider-capabilities/openrouter`](packages/openrouter.md) | OpenRouter: API de batch, ferramentas de servidor, wrapper de Agent SDK |
| [`@omp-provider-capabilities/qwen`](packages/qwen.md) | Qwen/Alibaba: API de batch (compatível com a OpenAI), wrapper de Agent SDK |
| [`@omp-provider-capabilities/together`](packages/together.md) | Together AI: API de batch (compatível com a OpenAI), wrapper de Agent SDK |
| [`@omp-provider-capabilities/mistral`](packages/mistral.md) | Mistral: API de batch, Agents API, wrapper de Agent SDK |
| [`@omp-provider-capabilities/cloudflare`](packages/cloudflare.md) | Cloudflare Workers AI: batch assíncrono (baseado em filas), wrapper de Agent SDK |
| [`@omp-provider-capabilities/anonymous-providers`](packages/anonymous-providers.md) | Modelos gratuitos que não exigem conta (modelos gratuitos da Kilo, AI Horde). Cada um está desligado até o ativar |
| [`google`](packages/google.md) … [`junie`](packages/junie.md) | **Não promovidos**: o OMPv1 já os inclui no catálogo e faz o streaming; ver o documento native-first acima |

### Adaptadores de harness (12)

Cada adaptador de harness instala-se de forma independente e regista automaticamente as suas ferramentas OMP. Instale só o que precisar.

Todos os pacotes de harness promovidos registam três ferramentas OMP:
- **`*_spawn`** — Inicia uma nova sessão
- **`*_status`** — Consulta o estado da sessão e devolve a resposta do agente quando termina
- **`*_cancel`** — Cancela uma sessão em curso

| Pacote | SDK/Protocolo | Ferramentas OMP |
|---|---|---|
| [`@omp-provider-capabilities/claude-code`](packages/claude-code.md) | `@anthropic-ai/claude-agent-sdk` | `claude_code_spawn`, `claude_code_status`, `claude_code_cancel` |
| [`@omp-provider-capabilities/codex`](packages/codex.md) | `@openai/codex-sdk` | `codex_spawn`, `codex_status`, `codex_cancel` |
| [`@omp-provider-capabilities/google-adk`](packages/google-adk.md) | `@google/adk` | `google_adk_spawn`, `google_adk_status`, `google_adk_cancel` |
| [`@omp-provider-capabilities/copilot`](packages/copilot.md) | `@microsoft/copilot-sdk` | `copilot_spawn`, `copilot_status`, `copilot_cancel` |
| [`@omp-provider-capabilities/muse-code-harness`](packages/muse-code-harness.md) | `@muse-code/sdk` (MSP) | `muse_code_spawn`, `muse_code_status`, `muse_code_cancel` |
| [`@omp-provider-capabilities/opencode-harness`](packages/opencode-harness.md) | `@opencode/sdk` | `opencode_spawn`, `opencode_status`, `opencode_cancel` |
| [`@omp-provider-capabilities/grok-build`](packages/grok-build.md) | Cliente ACP partilhado | `grok_build_spawn`, `grok_build_status`, `grok_build_cancel` |
| [`@omp-provider-capabilities/dsh`](packages/dsh.md) | Cliente ACP partilhado | `dsh_spawn`, `dsh_status`, `dsh_cancel` |
| [`@omp-provider-capabilities/kimi-code`](packages/kimi-code.md) | Cliente ACP partilhado | `kimi_code_spawn`, `kimi_code_status`, `kimi_code_cancel` |
| [`@omp-provider-capabilities/kiro-harness`](packages/kiro-harness.md) | Cliente ACP partilhado | `kiro_spawn`, `kiro_status`, `kiro_cancel` |
| [`@omp-provider-capabilities/kilo-code`](packages/kilo-code.md) | Cliente ACP partilhado | `kilo_code_spawn`, `kilo_code_status`, `kilo_code_cancel` |
| [`@omp-provider-capabilities/mistral-vibe`](packages/mistral-vibe.md) | `vibe-acp` (Mistral Vibe) | `mistral_vibe_spawn`, `mistral_vibe_status`, `mistral_vibe_cancel` |

O Antigravity não tem pacote aqui: o OMPv1 suporta-o de forma nativa.

## Instalação no OMPv1

Cada pacote é uma extensão OMPv1 independente. Instale só o que precisar:

```bash
# Instalar um pacote de fornecedor (API de batch + ferramentas do lado do servidor)
omp plugin install @omp-provider-capabilities/anthropic

# Instalar um adaptador de harness (pacote independente)
omp plugin install @omp-provider-capabilities/claude-code

# Instalar a partir do catálogo de marketplace no GitHub
omp plugin marketplace add blyzer/omp-provider-capabilities
omp plugin install anthropic@omp-provider-capabilities

# Ligar uma cópia local do repositório
omp plugin link /path/to/omp-provider-capabilities/packages/anthropic

# Ou criar ligações simbólicas de todos os pacotes instaláveis, para desenvolvimento local
bash scripts/install.sh user

# Carregar a partir do código-fonte (uma única execução)
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

`core` e `harness` são **bibliotecas** (não têm função de fábrica de extensão). Instale os pacotes de fornecedores e adaptadores, que dependem delas.

### Como o OMPv1 deteta a extensão

O OMPv1 procura nos diretórios de extensões:
1. `package.json` com o manifesto `omp.extensions` → usa as entradas declaradas
2. `index.ts` ou `index.js` → carrega-o como ponto de entrada

Cada pacote em `packages/` é uma extensão independente, que o OMP carrega em separado.

### Verificar a instalação

Depois de instalar, confirme que a extensão foi carregada:

```
/extensions
```

Deverá ver entradas dos pacotes `omp-provider-capabilities`.

## Requisitos do sistema

- **OMPv1** — A extensão corre dentro do runtime de extensões do OMPv1
- **Node.js 20+** ou **Bun** — Para desenvolvimento e compilação
- **TypeScript 5.6+** — Para verificação de tipos

## Funcionalidades principais

### Execução em batch

Envie pedidos às API de batch dos fornecedores, acompanhe-os e recolha os resultados (com uma redução de custos até 50%):

| Fornecedor | Pacote | Desconto | Protocolo |
|---|---|---|---|
| Anthropic | `anthropic` | 50% | Message Batches API |
| OpenAI | `openai` | 50% | Batch API |
| xAI | `xai` | 20% | Ficheiro JSONL, API de batch da xAI |
| OpenRouter | `openrouter` | Normalmente 50% | Pedidos inline, API de batch da OpenRouter |
| Qwen | `qwen` | 50% | Batch compatível com a OpenAI |
| Together AI | `together` | Nenhum para modelos de chat | Ficheiro JSONL, API de batch da Together |
| Mistral | `mistral` | 50% | Ficheiro JSONL, API de batch jobs |
| Cloudflare | `cloudflare` | N/D | Assíncrono, baseado em filas |

Cada pacote regista duas ferramentas:

- `<provider>_batch_submit` envia os pedidos e devolve o id do trabalho. À exceção da Anthropic e da xAI, todos os fornecedores executam um único modelo por batch.
- `<provider>_batch_job` recebe uma `action`: `list`, `status`, `results` ou `cancel`. Os batches cancelados ou expirados conservam os resultados parciais quando o fornecedor os devolve; a OpenRouter não devolve nenhum para um batch cancelado, salvo se tiver sido executado pela OpenAI.

Os trabalhos, incluindo prompts e resultados, são guardados em `.batch-store.json`, no diretório de trabalho. Mantenha esse ficheiro fora do controlo de versões.

Todos os clientes de batch partilham a mesma máquina de estados, a mesma persistência duradoura em JSON e o mesmo avaliador de elegibilidade, fornecidos pelo `core`.

### Harnesses com SDK do fabricante ou ACP

Os adaptadores de harness envolvem **os SDK oficiais dos fabricantes ou as suas CLI com ACP**. Não substituem os fornecedores de chat do OMPv1.

| Fabricante | Interface oficial | Pacote de harness |
|---|---|---|
| Anthropic | `@anthropic-ai/claude-agent-sdk` | `@omp-provider-capabilities/claude-code` |
| OpenAI Codex | `@openai/codex-sdk` | `@omp-provider-capabilities/codex` |
| Google ADK | `@google/adk` | `@omp-provider-capabilities/google-adk` |
| Microsoft | `@microsoft/copilot-sdk` | `@omp-provider-capabilities/copilot` |
| Meta Muse | `@muse-code/sdk` | `@omp-provider-capabilities/muse-code-harness` |
| OpenCode | `@opencode/sdk` | `@omp-provider-capabilities/opencode-harness` |
| xAI / DeepSeek / Kimi / Kiro / Kilo / Mistral Vibe | CLI do fabricante com ACP | `grok-build`, `dsh`, `kimi-code`, `kiro-harness`, `kilo-code`, `mistral-vibe` |
| Google Antigravity | **Nativo do OMPv1** (fora deste repositório) | — |

Quando aplicável, os SDK são dependências peer opcionais.

### Adaptadores do protocolo ACP

O pacote `harness` fornece um cliente ACP (Agent Client Protocol) partilhado. Cada harness baseado em ACP é um pacote separado:

| Pacote de harness | Comando | Protocolo |
|---|---|---|
| `@omp-provider-capabilities/grok-build` | `grok agent stdio` | ACP (stdio) |
| `@omp-provider-capabilities/dsh` | `dsh acp` | ACP (stdio) |
| `@omp-provider-capabilities/kimi-code` | `kimi acp` | ACP (stdio) |
| `@omp-provider-capabilities/kiro-harness` | `kiro-cli acp` | ACP (stdio) |
| `@omp-provider-capabilities/kilo-code` | `kilo acp` | ACP (stdio) |
| `@omp-provider-capabilities/mistral-vibe` | `vibe-acp` | ACP (stdio) |

O ACP exige uma ligação stdio ativa: destina-se à integração com IDE e ferramentas, não à execução autónoma em segundo plano. Consulte a [página do `harness`](packages/harness.md) para conhecer as alternativas em modo headless.

### SDK oficial de MCP

O pacote `core` usa o `@modelcontextprotocol/sdk` oficial (v1.32.2), com transportes stdio, SSE e HTTP, e segurança de tipos através do Zod.

### Descoberta automática de definições

A maioria dos pacotes declara `omp.settings` no `package.json`. A interface de definições de plugins do OMPv1 (⌘,) apresenta-as automaticamente. O `settings-registry.ts` do core dá acesso programático às definições, para comandos slash e configuração entre pacotes. Pôr `*.enabled` a `false` retira as ferramentas correspondentes no próximo arranque do OMP. A ordem de prioridade é: variáveis de ambiente `OMP_PROVIDER_CAPABILITIES_<PACOTE>_<DEFINIÇÃO>`, o `.omp/plugin-overrides.json` do projeto, as definições de plugins do OMP e `ompProviderCapabilities.<pacote>` no `config.yml`. `batch.enabled` e `harness.enabled`, diretamente sob `ompProviderCapabilities`, desativam todos os pacotes desse tipo. `anonymous.<name>.enabled` não aparece nessa interface: defina-a no `config.yml` ou com uma variável de ambiente.

### Ciclos de agente para o seu próprio código

Os pacotes de fornecedores exportam classes como `DeepSeekAgentSDK`, que executam um ciclo de várias interações com chamadas a ferramentas. As chamadas, os resultados e o raciocínio voltam ao fornecedor no formato que lhe é próprio, e `result.history` pode ser passado à execução seguinte, mesmo com outro fornecedor. Kiro, Junie e Devin não têm uma API pública de chat, pelo que as respetivas classes indicam que não estão disponíveis.

## Cobertura por fornecedor

| Fornecedor | Pacote do fornecedor | Batch | Ferramentas de servidor | Agent SDK | Pacote de harness |
|---|---|---|---|---|---|
| Anthropic | `anthropic` | ✓ | Advisor Tool, Tool Search, Programmatic Tools (Watchdog = nativo do OMP) | harness | `claude-code` |
| OpenAI | `openai` | ✓ | Code Interpreter / File Search | harness | `codex` |
| xAI | `xai` | ✓ | Agênticas (exceto pesquisa) | harness | `grok-build` |
| OpenRouter | `openrouter` | ✓ | centrado em batch | — | — |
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

Os testes correm sem credenciais reais de API (`bun test`).

| Ficheiro de teste | Cobertura |
|---|---|
| `packages/core/tests/*.test.ts` | Máquina de estados dos batches, persistência, elegibilidade, capacidades |
| `packages/harness/tests/harness.test.ts` | Contrato do driver, tipos, gestor de sessões |
| `packages/harness/tests/protocol/acp.test.ts` | Cliente do protocolo ACP, transporte JSON-RPC |
| `packages/claude-code/tests/*.test.ts` | Adaptador de harness do Claude Code |
| `packages/codex/tests/*.test.ts` | Harness do Codex (`@openai/codex-sdk`) |
| `packages/google-adk/tests/*.test.ts` | Harness do Google ADK |
| `tests/agent-loops.test.ts` | Chamadas a ferramentas e resultados devolvidos pelos agentes de HTTP direto |
| `tests/anonymous-providers*.test.ts` | Fornecedores de ativação voluntária que não exigem conta |
| `packages/muse-code-harness/tests/*.test.ts` | Adaptador de harness do Muse Code |
| `packages/grok-build/tests/*.test.ts` | Adaptador ACP do Grok Build |
| `packages/copilot/tests/*.test.ts` | Adaptador de harness do Copilot |

## Documentação

- [Matriz de capacidades](../../research/provider-capabilities/CAPABILITY_MATRIX.md) — Análise completa das capacidades dos fornecedores
- [Arquitetura modular](../../research/provider-capabilities/MODULAR_ARCHITECTURE.md) — Estrutura e conceção dos pacotes
- [Guia de instalação](INSTALLATION.md) — Instruções de instalação detalhadas
- [Documentação i18n](../README.md) — Documentação traduzida para espanhol (es, es-do), português (pt, pt-br), chinês (zh), japonês (ja), coreano (ko), alemão (de) e turco (tr)

## Contribuir

Consulte [CONTRIBUTING.md](../../../CONTRIBUTING.md) (em inglês). Comunique os problemas de segurança [em privado](../../../SECURITY.md), não numa issue.

## Licença

[MIT](../../../LICENSE)
