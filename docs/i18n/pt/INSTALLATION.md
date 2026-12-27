# Guia de instalação

Pode instalar esta extensão de **4 formas**, consoante as suas necessidades.

## Início rápido

A forma mais rápida de começar a partir de uma cópia local do repositório:

```bash
cd /path/to/omp-provider-capabilities
bash scripts/install.sh user
```

Este comando cria ligações simbólicas dos **20 pacotes de extensão promovidos** (fornecedores de batch e harnesses dos fabricantes) em `~/.omp/agent/extensions/`, onde o OMPv1 os descobre automaticamente.

`core` e `harness` são **bibliotecas**. O script ignora os pacotes só para importação (`google`, `deepseek`, `kimi`, …), porque o OMPv1 já cobre esses fornecedores, e também o `anonymous-providers`, que se instala pelo nome. O Antigravity não tem pacote aqui: o OMPv1 suporta-o de forma nativa.

---

## Método 1: Marketplace do OMP

O repositório contém um catálogo de marketplace do OMP em `.omp-plugin/marketplace.json`:

```bash
# Adicionar este repositório como marketplace
omp plugin marketplace add blyzer/omp-provider-capabilities

# Ver os plugins disponíveis
omp plugin discover omp-provider-capabilities

# Instalar um fornecedor ou um adaptador de harness
omp plugin install anthropic@omp-provider-capabilities
omp plugin install claude-code@omp-provider-capabilities
```

### Plugins disponíveis no marketplace

Só os plugins promovidos (fornecedores de batch e harnesses dos fabricantes, incluindo o `mistral-vibe`). Os pacotes só para importação e o `anonymous-providers` estão no npm, mas não neste catálogo.

| Plugin | Descrição |
|---|---|
| `anthropic@…` … `cloudflare@…` | Fornecedores com batch ou ferramentas alojadas próprias |
| `claude-code@…` `codex@…` `copilot@…` `google-adk@…` `muse-code-harness@…` `opencode-harness@…` | Adaptadores de harness com SDK oficial |
| `grok-build@…` `dsh@…` `kimi-code@…` `kiro-harness@…` `kilo-code@…` `mistral-vibe@…` | Adaptadores de harness ACP |

---

## Método 2: npm + omppackages.com (recomendado para distribuição pública)

Cada pacote é publicado no npm. Uma vez no npm, os pacotes aparecem automaticamente em [omppackages.com](https://omppackages.com), o catálogo oficial de plugins do OMP, ao fim de cerca de 30 minutos. O catálogo procura no npm pacotes com as palavras-chave `omp-package`, `omp-plugin`, `omp-extension` ou `oh-my-pi`.

### Publicar no npm

```bash
# Simulação: mostra o que seria publicado
bash scripts/publish.sh

# Publicar todos os pacotes
bash scripts/publish.sh publish

# Publicar um só pacote
bash scripts/publish.sh publish anthropic
```

A CI também publica a cada push para `main` (`.github/workflows/publish.yml`), desde que `NPM_TOKEN` esteja definido. Nos pull requests, o mesmo fluxo de trabalho é executado como simulação, sem o token.

### Como o omppackages.com descobre o seu pacote

O site percorre o npm a cada 30 minutos à procura de pacotes com palavras-chave relacionadas com o OMP. Os pacotes de extensão deste repositório incluem as palavras-chave necessárias, por isso aparecem automaticamente depois de publicados.

Estado dos pacotes em omppackages.com:
- **Built for omp** — O pacote tem uma palavra-chave do OMP
- **Works on omp** — Pelo menos um utilizador indica que funciona
- **Broken on omp** — Há mais utilizadores a indicar que não funciona do que a indicar que funciona
- **Tested by omp packages** — O teste automático do catálogo foi concluído com êxito

### Instalar a partir do npm ou do omppackages.com

```bash
# Instalar com o gestor de plugins do OMP (obtém os pacotes do npm)
omp plugin install @omp-provider-capabilities/anthropic
omp plugin install @omp-provider-capabilities/claude-code

# Ou instalar com o npm no diretório de plugins do OMP
cd ~/.omp/plugins
npm install @omp-provider-capabilities/anthropic @omp-provider-capabilities/claude-code
```

O manifesto `omp.extensions` de cada pacote de **extensão** indica ao OMPv1 que ficheiros TypeScript deve carregar. Não é preciso compilar: o OMPv1 carrega os ficheiros `.ts` diretamente através do Bun.

---

## Método 3: Ligação simbólica direta (desenvolvimento e uso local)

```bash
# Instalar todos os pacotes de extensão no diretório do utilizador
bash scripts/install.sh user

# Instalar todos no diretório do projeto
bash scripts/install.sh project

# Instalar um só pacote
bash scripts/install.sh anthropic user
bash scripts/install.sh claude-code user
```

### O que o script faz

1. Cria `~/.omp/agent/extensions/@omp-provider-capabilities-anthropic` → ligação simbólica para `packages/anthropic/`
2. Cria `~/.omp/agent/extensions/@omp-provider-capabilities-claude-code` → ligação simbólica para `packages/claude-code/`
3. E assim sucessivamente para cada pacote de **extensão** (exceto `core` / `harness`)

O OMPv1 descobre estes diretórios, lê o campo `omp.extensions` do respetivo `package.json` e carrega diretamente os ficheiros TypeScript da extensão.

### Verificar a instalação

```bash
# Iniciar o OMP e ver as extensões carregadas
omp /extensions

# Ou verificar o diretório
ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-*
```

---

## Método 4: Carregamento pontual a partir do código-fonte

```bash
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
omp -e /path/to/omp-provider-capabilities/packages/claude-code/src/index.ts
```

---

## Como o OMPv1 carrega as extensões

O OMPv1 descobre as extensões por **4 vias**:

| Prioridade | Origem | Exemplo |
|---|---|---|
| 1 | Descoberta automática (utilizador) | `~/.omp/agent/extensions/` |
| 2 | Descoberta automática (projeto) | `<cwd>/.omp/extensions/` |
| 3 | Plugins instalados | `~/.omp/plugins/node_modules/` |
| 4 | Opção explícita na CLI | `omp -e /path/to/extension.ts` |

Para cada diretório encontrado, o OMPv1:
1. Lê `package.json` → array `omp.extensions` (ou `pi.extensions`, no formato antigo)
2. Carrega cada entrada como módulo TypeScript através do Bun
3. Chama a função de fábrica exportada, passando-lhe a `ExtensionAPI`

**Não é preciso compilar**: o Bun executa TypeScript nativamente.

---

## Requisitos do sistema

### Obrigatórios
- **OMPv1** — Instalado e a funcionar (`omp --version`)
- **Node.js 20+** ou **Bun** — Para executar TypeScript

### Opcionais (para os adaptadores de harness)
- **CLI / SDK dos harnesses** — Os próprios executáveis dos harnesses ou os SDK peer (Claude Code, Codex, `dsh`, `grok`, etc.)

### Requisitos específicos de cada harness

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

### Configuração ao nível do utilizador

```yaml
# ~/.omp/agent/config.yml
extensions:
  - ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic
  - ~/.omp/agent/extensions/@omp-provider-capabilities-claude-code
```

### Configuração ao nível do projeto

```yaml
# .omp/config.yml
extensions:
  - ./extensions/@omp-provider-capabilities-anthropic
```

### Opção na CLI

```bash
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

### Idioma

Os pacotes podem mostrar os nomes das ferramentas, as mensagens curtas de estado e os avisos no teu idioma. Por predefinição, usam inglês. Reinicia o OMP depois de mudares:

```yaml
# ~/.omp/agent/config.yml
ompProviderCapabilities:
  ui:
    language: pt
```

`language` pode ser `es`, `pt`, `pt-br`, `zh`, `ja`, `ko`, `de` ou `tr`. `auto` usa o idioma do teu terminal (`LC_ALL`, `LC_MESSAGES` ou `LANG`). A variável de ambiente `OMP_PROVIDER_CAPABILITIES_UI_LANGUAGE` faz o mesmo. Os ecrãs do OMP, as descrições das definições, as instruções para o modelo, os resultados dos lotes e os erros de um fornecedor continuam em inglês.

Falta o teu idioma? [Pede-o](https://github.com/blyzer/omp-provider-capabilities/issues/new?template=language_request.yml).

---

## Resolução de problemas

### A extensão não é carregada

1. Confirme que o OMP encontra a extensão:
   ```bash
   omp /extensions
   ```
2. Verifique se a ligação simbólica ou o caminho estão corretos:
   ```bash
   ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic/
   ```
3. Verifique o manifesto `omp.extensions`:
   ```bash
   cat ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic/package.json | grep -A2 extensions
   ```
4. Confirme que o módulo exporta `export default function (pi) { … }`. As bibliotecas `core` e `harness` não o fazem, de propósito.

### Erros de TypeScript

O OMPv1 carrega os ficheiros `.ts` diretamente através do Bun. Se vir erros de TypeScript, confirme que:
- A sua instalação do OMP satisfaz a dependência peer `@oh-my-pi/pi-coding-agent`
- O ficheiro da extensão exporta uma função por omissão (`export default`)

### Harness não encontrado

O adaptador de harness procura o executável da CLI no PATH (adaptadores ACP) ou o SDK peer opcional. Confirme com:
```bash
which claude  # Para o Claude Code
which codex   # Para o Codex
which dsh     # Para o DSH
```

Se instalou o adaptador com `omp plugin install`, instale o SDK do fabricante dentro de `~/.omp/plugins` (primeiro `cd ~/.omp/plugins`, depois `npm install <sdk>`). Noutro diretório, o adaptador não o encontra.

---

## Desinstalar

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

### Extensões por ligação simbólica
```bash
rm -rf ~/.omp/agent/extensions/@omp-provider-capabilities-*
```
