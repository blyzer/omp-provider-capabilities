# Guia de instalação

Esta extensão pode ser instalada de **4 formas**, conforme a sua necessidade.

## Início rápido

A forma mais rápida de começar a partir de um checkout local:

```bash
cd /path/to/omp-provider-capabilities
bash scripts/install.sh user
```

Isso cria links simbólicos dos **20 pacotes de extensão promovidos** (provedores de batch + harnesses dos fabricantes) em `~/.omp/agent/extensions/`, onde o OMPv1 os descobre automaticamente.

`core` e `harness` são **bibliotecas**. O script ignora os pacotes somente para importação (`google`, `deepseek`, `kimi`, …), porque o OMPv1 já cobre esses provedores, e também o `anonymous-providers`, que você instala pelo nome. O Antigravity não tem pacote aqui: o OMPv1 já oferece suporte nativo a ele.

---

## Método 1: Marketplace do OMP

O repositório contém um catálogo de marketplace do OMP em `.omp-plugin/marketplace.json`:

```bash
# Adicionar este repositório como marketplace
omp plugin marketplace add blyzer/omp-provider-capabilities

# Ver os plugins disponíveis
omp plugin discover omp-provider-capabilities

# Instalar um provedor ou um adaptador de harness
omp plugin install anthropic@omp-provider-capabilities
omp plugin install claude-code@omp-provider-capabilities
```

### Plugins disponíveis no marketplace

Somente os plugins promovidos (provedores de batch + harnesses dos fabricantes, incluindo o `mistral-vibe`). Os pacotes somente para importação e o `anonymous-providers` estão no npm, mas não neste catálogo.

| Plugin | Descrição |
|---|---|
| `anthropic@…` … `cloudflare@…` | Provedores com batch ou ferramentas hospedadas exclusivas |
| `claude-code@…` `codex@…` `copilot@…` `google-adk@…` `muse-code-harness@…` `opencode-harness@…` | Adaptadores de harness com SDK oficial |
| `grok-build@…` `dsh@…` `kimi-code@…` `kiro-harness@…` `kilo-code@…` `mistral-vibe@…` | Adaptadores de harness via ACP |

---

## Método 2: npm + omppackages.com (recomendado para distribuição pública)

Cada pacote é publicado no npm. A partir daí, ele aparece automaticamente em [omppackages.com](https://omppackages.com), o catálogo oficial de plugins do OMP, em cerca de 30 minutos. O catálogo procura no npm pacotes com as palavras-chave `omp-package`, `omp-plugin`, `omp-extension` ou `oh-my-pi`.

### Publicar no npm

```bash
# Simulação: mostra o que seria publicado
bash scripts/publish.sh

# Publicar todos os pacotes
bash scripts/publish.sh publish

# Publicar só um pacote
bash scripts/publish.sh publish anthropic
```

O CI também publica a cada push em `main` (`.github/workflows/publish.yml`), desde que `NPM_TOKEN` esteja definido. Nos pull requests, o mesmo fluxo de trabalho roda como simulação, sem o token.

### Como o omppackages.com descobre o seu pacote

O site varre o npm a cada 30 minutos em busca de pacotes com palavras-chave ligadas ao OMP. Os pacotes de extensão deste repositório já incluem as palavras-chave necessárias, então aparecem automaticamente depois da publicação.

Status dos pacotes no omppackages.com:
- **Built for omp** — O pacote tem uma palavra-chave do OMP
- **Works on omp** — Pelo menos um usuário relata que funciona
- **Broken on omp** — Mais usuários relatam que está quebrado do que funcionando
- **Tested by omp packages** — O teste automatizado do catálogo passou

### Instalar pelo npm ou pelo omppackages.com

```bash
# Instalar pelo gerenciador de plugins do OMP (baixa do npm)
omp plugin install @omp-provider-capabilities/anthropic
omp plugin install @omp-provider-capabilities/claude-code

# Ou instalar com o npm no diretório de plugins do OMP
cd ~/.omp/plugins
npm install @omp-provider-capabilities/anthropic @omp-provider-capabilities/claude-code
```

O manifesto `omp.extensions` de cada pacote de **extensão** indica ao OMPv1 quais arquivos TypeScript carregar. Não há etapa de compilação: o OMPv1 carrega os arquivos `.ts` diretamente pelo Bun.

---

## Método 3: Link simbólico direto (desenvolvimento e uso local)

```bash
# Instalar todos os pacotes de extensão no diretório do usuário
bash scripts/install.sh user

# Instalar todos no diretório do projeto
bash scripts/install.sh project

# Instalar só um pacote
bash scripts/install.sh anthropic user
bash scripts/install.sh claude-code user
```

### O que o script faz

1. Cria `~/.omp/agent/extensions/@omp-provider-capabilities-anthropic` → link simbólico para `packages/anthropic/`
2. Cria `~/.omp/agent/extensions/@omp-provider-capabilities-claude-code` → link simbólico para `packages/claude-code/`
3. E assim por diante para cada pacote de **extensão** (exceto `core` / `harness`)

O OMPv1 descobre esses diretórios, lê o campo `omp.extensions` do `package.json` de cada um e carrega os arquivos TypeScript da extensão diretamente.

### Verificar a instalação

```bash
# Iniciar o OMP e ver as extensões carregadas
omp /extensions

# Ou verificar o diretório
ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-*
```

---

## Método 4: Carregamento avulso a partir do código-fonte

```bash
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
omp -e /path/to/omp-provider-capabilities/packages/claude-code/src/index.ts
```

---

## Como o OMPv1 carrega extensões

O OMPv1 descobre extensões por **4 caminhos**:

| Prioridade | Origem | Exemplo |
|---|---|---|
| 1 | Descoberta automática (usuário) | `~/.omp/agent/extensions/` |
| 2 | Descoberta automática (projeto) | `<cwd>/.omp/extensions/` |
| 3 | Plugins instalados | `~/.omp/plugins/node_modules/` |
| 4 | Flag explícita na CLI | `omp -e /path/to/extension.ts` |

Para cada diretório encontrado, o OMPv1:
1. Lê `package.json` → array `omp.extensions` (ou `pi.extensions`, no formato legado)
2. Carrega cada entrada como módulo TypeScript pelo Bun
3. Chama a função factory exportada, passando a `ExtensionAPI`

**Não é preciso compilar nada**: o Bun executa TypeScript nativamente.

---

## Requisitos do sistema

### Obrigatórios
- **OMPv1** — Instalado e funcionando (`omp --version`)
- **Node.js 20+** ou **Bun** — Para executar TypeScript

### Opcionais (para adaptadores de harness)
- **CLIs / SDKs dos harnesses** — Os executáveis dos harnesses ou os SDKs peer (Claude Code, Codex, `dsh`, `grok` etc.)

### Requisitos de cada harness

| Pacote de harness | Necessário |
|---|---|
| `claude-code` | `@anthropic-ai/claude-agent-sdk` / Claude Code (+ `ANTHROPIC_API_KEY`) |
| `codex` | `@openai/codex-sdk` |
| `google-adk` | `@google/adk` (+ `GOOGLE_GENAI_API_KEY`) |
| `copilot` | `@microsoft/copilot-sdk` |
| `muse-code-harness` | `@muse-code/sdk` (+ CLI `muse`) |
| `opencode-harness` | `@opencode/sdk` |
| `grok-build` | CLI `grok` (ACP stdio) |
| `dsh` | CLI `dsh` (ACP stdio) |
| `kimi-code` | CLI `kimi` (ACP stdio) |
| `kiro-harness` | `kiro-cli` (ACP stdio) |
| `kilo-code` | CLI `kilo` (ACP stdio) |
| `mistral-vibe` | `vibe-acp` (ACP do Mistral Vibe) |

---

## Configuração

### Configuração do usuário

```yaml
# ~/.omp/agent/config.yml
extensions:
  - ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic
  - ~/.omp/agent/extensions/@omp-provider-capabilities-claude-code
```

### Configuração do projeto

```yaml
# .omp/config.yml
extensions:
  - ./extensions/@omp-provider-capabilities-anthropic
```

### Flag da CLI

```bash
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

### Idioma

Os pacotes podem mostrar os nomes das ferramentas, as mensagens curtas de status e os avisos no seu idioma. O padrão é inglês. Reinicie o OMP depois de mudar:

```yaml
# ~/.omp/agent/config.yml
ompProviderCapabilities:
  ui:
    language: pt-br
```

`language` pode ser `es`, `pt`, `pt-br`, `zh`, `ja`, `ko`, `de` ou `tr`. `auto` usa o idioma do seu terminal (`LC_ALL`, `LC_MESSAGES` ou `LANG`). A variável de ambiente `OMP_PROVIDER_CAPABILITIES_UI_LANGUAGE` faz o mesmo. As telas do OMP, as descrições das configurações, as instruções para o modelo, os resultados dos lotes e os erros de um provedor continuam em inglês.

Falta o seu idioma? [Peça aqui](https://github.com/blyzer/omp-provider-capabilities/issues/new?template=language_request.yml).

---

## Solução de problemas

### A extensão não carrega

1. Verifique se o OMP encontra a extensão:
   ```bash
   omp /extensions
   ```
2. Confira se o link simbólico ou o caminho está correto:
   ```bash
   ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic/
   ```
3. Confira o manifesto `omp.extensions`:
   ```bash
   cat ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic/package.json | grep -A2 extensions
   ```
4. Confirme que o módulo exporta `export default function (pi) { … }`. As bibliotecas `core` e `harness` não fazem isso, de propósito.

### Erros de TypeScript

O OMPv1 carrega arquivos `.ts` diretamente pelo Bun. Se aparecerem erros de TypeScript, verifique se:
- A dependência peer `@oh-my-pi/pi-coding-agent` é atendida pela sua instalação do OMP
- O arquivo da extensão exporta uma função default

### Harness não encontrado

O adaptador de harness procura o executável da CLI no PATH (adaptadores ACP) ou o SDK peer opcional. Verifique:
```bash
which claude  # Para o Claude Code
which codex   # Para o Codex
which dsh     # Para o DSH
```

Se você instalou o adaptador com `omp plugin install`, instale o SDK do fabricante dentro de `~/.omp/plugins` (primeiro `cd ~/.omp/plugins`, depois `npm install <sdk>`). Em outro diretório, o adaptador não o encontra.

---

## Desinstalação

### Plugins do marketplace
```bash
omp plugin uninstall anthropic@omp-provider-capabilities
omp plugin uninstall claude-code@omp-provider-capabilities
```

### Pacotes npm
```bash
cd ~/.omp/plugins
npm uninstall @omp-provider-capabilities/anthropic @omp-provider-capabilities/claude-code
```

### Extensões com link simbólico
```bash
rm -rf ~/.omp/agent/extensions/@omp-provider-capabilities-*
```
