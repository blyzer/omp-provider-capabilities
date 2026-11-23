# Guia de Instalação

Esta extensão pode ser instalada de **4 formas**, dependendo das suas necessidades.

## Início Rápido

A forma mais rápida de começar:

```bash
cd ~/repositories/omp-provider-capabilities/omp1
bash scripts/install.sh user
```

Isso cria links simbólicos de todos os 19 pacotes para `~/.omp/agent/extensions/` onde o OMPv1 os descobre automaticamente.

---

## Método 1: Marketplace do OMP (Recomendado para Distribuição)

O repositório contém um catálogo de marketplace do OMP em `.omp-plugin/marketplace.json`. Uma vez que o repositório seja publicado no GitHub, os usuários podem instalar plugins individuais:

```bash
# Adicionar este repositório como marketplace
omp plugin marketplace add blyzer/omp-provider-capabilities

# Navegar plugins disponíveis
omp plugin discover omp-provider-capabilities

# Instalar o plugin de orquestração de harness
omp plugin install harness@omp-provider-capabilities

# Instalar um provedor específico
omp plugin install anthropic@omp-provider-capabilities
```

**Nota:** O marketplace requer que o repositório esteja no GitHub. Uma vez que o PR #9 for mesclado e a branch `main` contenha `.omp-plugin/marketplace.json`, este método estará disponível.

### Plugins Disponíveis no Marketplace

| Plugin | Descrição |
|---|---|
| `harness@omp-provider-capabilities` | Orquestração multi-harness (23 adaptadores, sandboxing) |
| `anthropic@omp-provider-capabilities` | Anthropic batch, Advisor, Tool Search |
| `openai@omp-provider-capabilities` | OpenAI batch, ferramentas do lado do servidor |
| `xai@omp-provider-capabilities` | xAI batch, ferramentas agênticas |
| `openrouter@omp-provider-capabilities` | OpenRouter batch, ferramentas do servidor |
| `mistral@omp-provider-capabilities` | Mistral batch, Agents API |
| `qwen@omp-provider-capabilities` | Qwen/Alibaba batch |
| `together@omp-provider-capabilities` | Together AI batch |
| `cloudflare@omp-provider-capabilities` | Cloudflare Workers AI async batch |
| `google@omp-provider-capabilities` | Antigravity CLI, Gemini |
| `devin@omp-provider-capabilities` | Devin AI harness, modelos SWE |
| `deepseek@omp-provider-capabilities` | DSH harness, modelos DeepSeek |
| `kimi@omp-provider-capabilities` | Kimi Code harness |
| `kiro@omp-provider-capabilities` | Kiro harness |
| `kilo@omp-provider-capabilities` | Kilo Code harness |
| `meta@omp-provider-capabilities` | Muse Code harness |
| `junie@omp-provider-capabilities` | JetBrains Junie |
| `keychain@omp-provider-capabilities` | Adaptador macOS Keychain |
| `core@omp-provider-capabilities` | Infraestrutura compartilhada |

---

## Método 2: npm + omppackages.com (Recomendado para Distribuição Pública)

Cada pacote é publicado no npm. Uma vez no npm, os pacotes aparecem automaticamente no [omppackages.com](https://omppackages.com) — o catálogo oficial de plugins do OMP — dentro de 30 minutos. O catálogo lê npm por pacotes com as palavras-chave `omp-package`, `omp-plugin`, `omp-extension`, ou `oh-my-pi`.

### Publicar no npm

```bash
# Execução de teste — ver o que seria publicado
bash scripts/publish.sh

# Publicar todos os pacotes
bash scripts/publish.sh publish

# Publicar apenas o pacote harness
bash scripts/publish.sh publish harness
```

### Como omppackages.com descobre seu pacote

O site varre o npm a cada 30 minutos por pacotes com palavras-chave relacionadas ao OMP. Todos os 19 pacotes deste repositório incluem as palavras-chave necessárias (`omp-package`, `omp-plugin`, `omp-extension`, `oh-my-pi`), então aparecem automaticamente após a publicação.

Status do pacote no omppackages.com:
- **Built for omp** — O pacote tem uma palavra-chave OMP
- **Works on omp** — Pelo menos um usuário relata que funciona
- **Broken on omp** — Mais usuários relatam quebrado do que funcionando
- **Tested by omp packages** — O teste automatizado do catálogo passou

### Instalar do npm ou omppackages.com

Uma vez publicados, os usuários podem navegar [omppackages.com](https://omppackages.com) para encontrar e instalar:

```bash
# Instalar via gerenciador de plugins do OMP (busca do npm)
omp plugin install @omp-provider-capabilities/harness
omp plugin install @omp-provider-capabilities/anthropic

# Ou instalar via npm no diretório de plugins do OMP
cd ~/.omp/plugins
npm install @omp-provider-capabilities/harness @omp-provider-capabilities/anthropic
```

O manifesto `omp.extensions` em cada pacote diz ao OMPv1 exatamente quais arquivos TypeScript carregar como extensões. Não é necessária etapa de compilação — OMPv1 carrega arquivos `.ts` diretamente via Bun.

---

## Método 3: Link Simbólico Direto (Desenvolvimento e Uso Local)

Para desenvolvimento ou uso local sem publicar, o script de instalação cria links simbólicos do seu diretório de extensões OMP para os pacotes fonte:

```bash
# Instalar todos os pacotes no diretório do usuário (~/.omp/agent/extensions/)
bash scripts/install.sh user

# Instalar todos os pacotes no diretório do projeto (.omp/extensions/)
bash scripts/install.sh project

# Instalar apenas o pacote harness
bash scripts/install.sh harness user

# Instalar apenas o provedor anthropic
bash scripts/install.sh anthropic user
```

### O que o script faz

1. Cria `~/.omp/agent/extensions/@omp-provider-capabilities-harness` → link simbólico para `packages/harness/`
2. Cria `~/.omp/agent/extensions/@omp-provider-capabilities-anthropic` → link simbólico para `packages/anthropic/`
3. E assim por diante para cada pacote...

OMPv1 descobre esses diretórios, lê o campo `omp.extensions` no `package.json` e carrega os arquivos de extensão TypeScript diretamente.

### Verificar Instalação

```bash
# Iniciar OMP e verificar extensões carregadas
omp /extensions

# Ou verificar o diretório
ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-*
```

---

## Como o OMPv1 Carrega Extensões

OMPv1 descobre extensões através de **4 caminhos**:

| Prioridade | Fonte | Exemplo |
|---|---|---|
| 1 | Auto-descoberto (usuário) | `~/.omp/agent/extensions/` |
| 2 | Auto-descoberto (projeto) | `<cwd>/.omp/extensions/` |
| 3 | Plugins instalados | `~/.omp/plugins/node_modules/` |
| 4 | Flag CLI explícita | `omp -e /path/to/extension.ts` |

Para cada diretório encontrado, OMPv1:
1. Lê `package.json` → array `omp.extensions` (ou `pi.extensions` para legado)
2. Carrega cada entrada como módulo TypeScript via Bun
3. Chama a função factory exportada com o `ExtensionAPI`

**Não é necessária compilação** — Bun lida com TypeScript nativamente em tempo de execução.

---

## Requisitos do Sistema

### Obrigatórios
- **OMPv1** — Instalado e funcionando (`omp --version`)
- **Node.js 18+** ou **Bun** — Para execução de TypeScript

### Opcionais (para orquestração completa de harness)
- **OVNFS** — Isolamento de sistema de arquivos copy-on-write (incluído com OMPv1)
- **VibeMon/E2B** — Isolamento de execução em microVM (`stencil-hq/vibeemon` ou `e2b.dev`)
- **Harness CLIs** — Os executáveis de harness reais (Claude Code, Codex, etc.)

### Requisitos específicos de harness

| Harness | Obrigatório |
|---|---|
| Claude Code | CLI `claude` instalado |
| Codex App Server | CLI `codex` ou App Server rodando |
| DSH (DeepSeek) | CLI `dsh` instalado |
| Devin AI | CLI `devin` + `devin auth login` |
| OpenCode | servidor `opencode` rodando |
| Qwen Code | CLI `qwen` instalado |
| Kiro | CLI `kiro-cli` instalado |
| Kilo Code | CLI `kilo` instalado |
| Kimi Code | CLI `kimi` instalado |
| Mistral Vibe | CLI `vibe` instalado |
| Hermes Agent | CLI `hermes` + REST API |
| Xiaomi MiMo Code | CLI `mimo` instalado |
| Command Code | CLI `cmd` instalado |
| Cline | CLI `cline` instalado |
| Cursor | CLI `agent` instalado |
| Deep Agents | CLI `dcode` instalado |
| fx | binário `fx` instalado |
| GitHub Copilot | CLI `copilot` instalado |
| Grok Build | CLI `grok` instalado |
| Antigravity CLI | CLI `agy` instalado |
| Meta Muse Code | CLI `muse` instalado |
| JetBrains Junie | CLI `junie` instalado |

---

## Configuração

### Configuração de usuário

```yaml
# ~/.omp/agent/config.yml
extensions:
  - ~/.omp/agent/extensions/@omp-provider-capabilities-harness/src/extension.ts
```

### Configuração do projeto

```yaml
# .omp/config.yml
extensions:
  - ./extensions/@omp-provider-capabilities-harness/src/extension.ts
```

### Flag CLI

```bash
omp -e /path/to/omp-provider-capabilities/omp1/packages/harness/src/extension.ts
```

---

## Solução de Problemas

### Extensão não carrega

1. Verificar se OMP pode encontrar a extensão:
   ```bash
   omp /extensions
   ```
2. Verificar se o link simbólico ou caminho está correto:
   ```bash
   ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-harness/
   ```
3. Verificar o manifesto `omp.extensions`:
   ```bash
   cat ~/.omp/agent/extensions/@omp-provider-capabilities-harness/package.json | grep -A2 extensions
   ```

### Erros de TypeScript

OMPv1 carrega arquivos `.ts` diretamente via Bun. Se você ver erros de TypeScript, certifique-se:
- A dependência peer `@oh-my-pi/pi-coding-agent` está satisfeita pela sua instalação OMP
- O arquivo de extensão exporta uma função padrão

### Harness não encontrado

O adaptador de harness verifica o executável CLI no PATH. Certifique-se:
```bash
which claude  # Para Claude Code
which codex   # Para Codex
which dsh     # Para DSH
```

---

## Desinstalar

### Plugins do marketplace
```bash
omp plugin uninstall harness@omp-provider-capabilities
```

### Pacotes npm
```bash
cd ~/.omp/plugins
npm uninstall @omp-provider-capabilities/harness
```

### Extensões com link simbólico
```bash
rm -rf ~/.omp/agent/extensions/@omp-provider-capabilities-*
```
