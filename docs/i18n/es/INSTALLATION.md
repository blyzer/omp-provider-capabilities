# Guía de Instalación

Esta extensión se puede instalar de **4 formas**, dependiendo de tus necesidades.

## Inicio Rápido

La forma más rápida de comenzar:

```bash
cd ~/repositories/omp-provider-capabilities/omp1
bash scripts/install.sh user
```

Esto crea enlaces simbólicos de todos los 19 paquetes a `~/.omp/agent/extensions/` donde OMPv1 los descubre automáticamente.

---

## Método 1: Marketplace de OMP (Recomendado para Distribución)

El repositorio contiene un catálogo de marketplace de OMP en `.omp-plugin/marketplace.json`. Una vez que el repositorio se publique en GitHub, los usuarios pueden instalar plugins individuales:

```bash
# Agregar este repositorio como marketplace
omp plugin marketplace add blyzer/omp-provider-capabilities

# Explorar plugins disponibles
omp plugin discover omp-provider-capabilities

# Instalar el plugin de orquestación de harness
omp plugin install harness@omp-provider-capabilities

# Instalar un proveedor específico
omp plugin install anthropic@omp-provider-capabilities
```

**Nota:** El marketplace requiere que el repositorio esté en GitHub. Una vez que se fusione el PR #9 y la rama `main` contenga `.omp-plugin/marketplace.json`, este método estará disponible.

### Plugins Disponibles en el Marketplace

| Plugin | Descripción |
|---|---|
| `harness@omp-provider-capabilities` | Orquestación multi-harness (23 adaptadores, sandboxing) |
| `anthropic@omp-provider-capabilities` | Anthropic batch, Advisor, Tool Search |
| `openai@omp-provider-capabilities` | OpenAI batch, herramientas del lado del servidor |
| `xai@omp-provider-capabilities` | xAI batch, herramientas agenticas |
| `openrouter@omp-provider-capabilities` | OpenRouter batch, herramientas del servidor |
| `mistral@omp-provider-capabilities` | Mistral batch, Agents API |
| `qwen@omp-provider-capabilities` | Qwen/Alibaba batch |
| `together@omp-provider-capabilities` | Together AI batch |
| `cloudflare@omp-provider-capabilities` | Cloudflare Workers AI async batch |
| `google@omp-provider-capabilities` | Antigravity CLI, Gemini |
| `devin@omp-provider-capabilities` | Devin AI harness, SWE models |
| `deepseek@omp-provider-capabilities` | DSH harness, DeepSeek models |
| `kimi@omp-provider-capabilities` | Kimi Code harness |
| `kiro@omp-provider-capabilities` | Kiro harness |
| `kilo@omp-provider-capabilities` | Kilo Code harness |
| `meta@omp-provider-capabilities` | Muse Code harness |
| `junie@omp-provider-capabilities` | JetBrains Junie |
| `keychain@omp-provider-capabilities` | macOS Keychain adapter |
| `core@omp-provider-capabilities` | Infraestructura compartida |

---

## Método 2: npm + omppackages.com (Recomendado para Distribución Pública)

Cada paquete se publica en npm. Una vez en npm, los paquetes aparecen automáticamente en [omppackages.com](https://omppackages.com) — el catálogo oficial de plugins de OMP — dentro de 30 minutos. El catálogo lee npm para paquetes con las palabras clave `omp-package`, `omp-plugin`, `omp-extension`, o `oh-my-pi`.

### Publicar en npm

```bash
# Ejecución de prueba — ver qué se publicaría
bash scripts/publish.sh

# Publicar todos los paquetes
bash scripts/publish.sh publish

# Publicar solo el paquete harness
bash scripts/publish.sh publish harness
```

### Cómo omppackages.com descubre tu paquete

El sitio escanea npm cada 30 minutos para paquetes con palabras clave relacionadas con OMP. Todos los 19 paquetes de este repositorio incluyen las palabras clave requeridas (`omp-package`, `omp-plugin`, `omp-extension`, `oh-my-pi`), por lo que aparecen automáticamente después de publicar.

Estado del paquete en omppackages.com:
- **Built for omp** — El paquete tiene una palabra clave de OMP
- **Works on omp** — Al menos un usuario reporta que funciona
- **Broken on omp** — Más usuarios reportan que está roto que funcionando
- **Tested by omp packages** — La prueba automatizada del catálogo pasó

### Instalar desde npm o omppackages.com

Una vez publicados, los usuarios pueden explorar [omppackages.com](https://omppackages.com) para encontrar e instalar:

```bash
# Instalar vía el gestor de plugins de OMP (obtiene desde npm)
omp plugin install @omp-provider-capabilities/harness
omp plugin install @omp-provider-capabilities/anthropic

# O instalar vía npm en el directorio de plugins de OMP
cd ~/.omp/plugins
npm install @omp-provider-capabilities/harness @omp-provider-capabilities/anthropic
```

El manifiesto `omp.extensions` en cada paquete le dice a OMPv1 exactamente qué archivos TypeScript cargar como extensiones. No se necesita paso de compilación — OMPv1 carga archivos `.ts` directamente vía Bun.

---

## Método 3: Enlace Simbólico Directo (Desarrollo y Uso Local)

Para desarrollo o uso local sin publicar, el script de instalación crea enlaces simbólicos desde tu directorio de extensiones de OMP a los paquetes fuente:

```bash
# Instalar todos los paquetes al directorio de usuario (~/.omp/agent/extensions/)
bash scripts/install.sh user

# Instalar todos los paquetes al directorio del proyecto (.omp/extensions/)
bash scripts/install.sh project

# Instalar solo el paquete harness
bash scripts/install.sh harness user

# Instalar solo el proveedor anthropic
bash scripts/install.sh anthropic user
```

### Qué hace el script

1. Crea `~/.omp/agent/extensions/@omp-provider-capabilities-harness` → enlace simbólico a `packages/harness/`
2. Crea `~/.omp/agent/extensions/@omp-provider-capabilities-anthropic` → enlace simbólico a `packages/anthropic/`
3. Y así sucesivamente para cada paquete...

OMPv1 descubre estos directorios, lee su campo `omp.extensions` en `package.json` y carga los archivos de extensión TypeScript directamente.

### Verificar Instalación

```bash
# Iniciar OMP y verificar extensiones cargadas
omp /extensions

# O verificar el directorio
ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-*
```

---

## Cómo OMPv1 Carga Extensiones

OMPv1 descubre extensiones a través de **4 rutas**:

| Prioridad | Fuente | Ejemplo |
|---|---|---|
| 1 | Auto-descubierto (usuario) | `~/.omp/agent/extensions/` |
| 2 | Auto-descubierto (proyecto) | `<cwd>/.omp/extensions/` |
| 3 | Plugins instalados | `~/.omp/plugins/node_modules/` |
| 4 | Bandera CLI explícita | `omp -e /path/to/extension.ts` |

Para cada directorio encontrado, OMPv1:
1. Lee `package.json` → array `omp.extensions` (o `pi.extensions` para legacy)
2. Carga cada entrada como un módulo TypeScript vía Bun
3. Llama la función factory exportada con el `ExtensionAPI`

**No se necesita compilación** — Bun maneja TypeScript nativamente en tiempo de ejecución.

---

## Requisitos del Sistema

### Requeridos
- **OMPv1** — Instalado y funcionando (`omp --version`)
- **Node.js 18+** o **Bun** — Para ejecución de TypeScript

### Opcionales (para orquestación completa de harness)
- **OVNFS** — Aislamiento de sistema de archivos copy-on-write (incluido con OMPv1)
- **VibeMon/E2B** — Aislamiento de ejecución en microVM (`stencil-hq/vibeemon` o `e2b.dev`)
- **Harness CLIs** — Los ejecutables de harness reales (Claude Code, Codex, etc.)

### Requisitos específicos de harness

| Harness | Requerido |
|---|---|
| Claude Code | CLI `claude` instalado |
| Codex App Server | CLI `codex` o App Server ejecutándose |
| DSH (DeepSeek) | CLI `dsh` instalado |
| Devin AI | CLI `devin` + `devin auth login` |
| OpenCode | servidor `opencode` ejecutándose |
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
| fx | binario `fx` instalado |
| GitHub Copilot | CLI `copilot` instalado |
| Grok Build | CLI `grok` instalado |
| Antigravity CLI | CLI `agy` instalado |
| Meta Muse Code | CLI `muse` instalado |
| JetBrains Junie | CLI `junie` instalado |

---

## Configuración

### Configuración de usuario

```yaml
# ~/.omp/agent/config.yml
extensions:
  - ~/.omp/agent/extensions/@omp-provider-capabilities-harness/src/extension.ts
```

### Configuración del proyecto

```yaml
# .omp/config.yml
extensions:
  - ./extensions/@omp-provider-capabilities-harness/src/extension.ts
```

### Bandera CLI

```bash
omp -e /path/to/omp-provider-capabilities/omp1/packages/harness/src/extension.ts
```

---

## Solución de Problemas

### Extensión no se carga

1. Verificar que OMP pueda encontrar la extensión:
   ```bash
   omp /extensions
   ```
2. Verificar que el enlace simbólico o ruta sea correcta:
   ```bash
   ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-harness/
   ```
3. Verificar el manifiesto `omp.extensions`:
   ```bash
   cat ~/.omp/agent/extensions/@omp-provider-capabilities-harness/package.json | grep -A2 extensions
   ```

### Errores de TypeScript

OMPv1 carga archivos `.ts` directamente vía Bun. Si ves errores de TypeScript, asegúrate:
- La dependencia peer `@oh-my-pi/pi-coding-agent` está satisfecha por tu instalación de OMP
- El archivo de extensión exporta una función por defecto

### Harness no encontrado

El adaptador de harness verifica el ejecutable CLI en PATH. Asegúrate:
```bash
which claude  # Para Claude Code
which codex   # Para Codex
which dsh     # Para DSH
```

---

## Desinstalar

### Plugins del marketplace
```bash
omp plugin uninstall harness@omp-provider-capabilities
```

### Paquetes npm
```bash
cd ~/.omp/plugins
npm uninstall @omp-provider-capabilities/harness
```

### Extensiones con enlace simbólico
```bash
rm -rf ~/.omp/agent/extensions/@omp-provider-capabilities-*
```
