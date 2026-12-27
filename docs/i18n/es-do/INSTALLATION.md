# Guía de instalación

Esta extensión se puede instalar de **4 maneras**, según lo que necesites.

## Inicio rápido

La forma más rápida de arrancar con una copia local:

```bash
cd /path/to/omp-provider-capabilities
bash scripts/install.sh user
```

Esto crea enlaces simbólicos de los **20 paquetes de extensión promocionados** (proveedores de batch + harnesses de fabricantes) en `~/.omp/agent/extensions/`, donde OMPv1 los detecta automáticamente.

`core` y `harness` son **librerías**. El script se salta los paquetes que solo se importan desde código (`google`, `deepseek`, `kimi`, …), porque OMPv1 ya cubre esos proveedores, y también `anonymous-providers`, que se instala por su nombre. Antigravity no tiene paquete aquí: OMPv1 lo soporta de forma nativa.

---

## Método 1: Marketplace de OMP

El repositorio trae un catálogo para el marketplace de OMP en `.omp-plugin/marketplace.json`:

```bash
# Agregar este repositorio como marketplace
omp plugin marketplace add blyzer/omp-provider-capabilities

# Ver los plugins disponibles
omp plugin discover omp-provider-capabilities

# Instalar un proveedor o un adaptador de harness
omp plugin install anthropic@omp-provider-capabilities
omp plugin install claude-code@omp-provider-capabilities
```

### Plugins disponibles en el marketplace

Solo están los plugins promocionados (proveedores de batch + harnesses de fabricantes, incluido `mistral-vibe`). Los paquetes que solo se importan y `anonymous-providers` están en npm, pero no en este catálogo.

| Plugin | Descripción |
|---|---|
| `anthropic@…` … `cloudflare@…` | Proveedores de batch / herramientas alojadas únicas |
| `claude-code@…` `codex@…` `copilot@…` `google-adk@…` `muse-code-harness@…` `opencode-harness@…` | Adaptadores de harness con SDK oficial |
| `grok-build@…` `dsh@…` `kimi-code@…` `kiro-harness@…` `kilo-code@…` `mistral-vibe@…` | Adaptadores de harness con ACP |

---

## Método 2: npm + omppackages.com (recomendado para distribución pública)

Cada paquete se publica en npm. Una vez ahí, aparece automáticamente en [omppackages.com](https://omppackages.com), el catálogo oficial de plugins de OMP, en unos 30 minutos. El catálogo busca en npm los paquetes con las palabras clave `omp-package`, `omp-plugin`, `omp-extension` u `oh-my-pi`.

### Publicar en npm

```bash
# Simulacro: ver qué se publicaría
bash scripts/publish.sh

# Publicar todos los paquetes
bash scripts/publish.sh publish

# Publicar un solo paquete
bash scripts/publish.sh publish anthropic
```

El CI también publica con cada push a `main` (`.github/workflows/publish.yml`) si `NPM_TOKEN` está configurado. En los pull requests se ejecuta el mismo flujo de trabajo como simulacro, sin el token.

### Cómo omppackages.com encuentra tu paquete

El sitio revisa npm cada 30 minutos buscando paquetes con palabras clave de OMP. Los paquetes de extensión de este repositorio ya las incluyen, así que aparecen solos después de publicarse.

Estados de un paquete en omppackages.com:
- **Built for omp** — El paquete tiene una palabra clave de OMP
- **Works on omp** — Al menos un usuario reporta que funciona
- **Broken on omp** — Hay más usuarios que lo reportan dañado que funcionando
- **Tested by omp packages** — Pasó la prueba automática del catálogo

### Instalar desde npm u omppackages.com

```bash
# Instalar con el gestor de plugins de OMP (descarga desde npm)
omp plugin install @omp-provider-capabilities/anthropic
omp plugin install @omp-provider-capabilities/claude-code

# O instalar con npm en el directorio de plugins de OMP
cd ~/.omp/plugins
npm install @omp-provider-capabilities/anthropic @omp-provider-capabilities/claude-code
```

El manifiesto `omp.extensions` de cada paquete de **extensión** le dice a OMPv1 cuáles archivos TypeScript cargar. No hay que compilar nada: OMPv1 carga los `.ts` directamente con Bun.

---

## Método 3: Enlace simbólico directo (desarrollo y uso local)

```bash
# Instalar todos los paquetes de extensión en el directorio del usuario
bash scripts/install.sh user

# Instalarlos todos en el directorio del proyecto
bash scripts/install.sh project

# Instalar un solo paquete
bash scripts/install.sh anthropic user
bash scripts/install.sh claude-code user
```

### Qué hace el script

1. Crea `~/.omp/agent/extensions/@omp-provider-capabilities-anthropic` → enlace simbólico a `packages/anthropic/`
2. Crea `~/.omp/agent/extensions/@omp-provider-capabilities-claude-code` → enlace simbólico a `packages/claude-code/`
3. Y así con cada paquete de **extensión** (`core` y `harness` no)

OMPv1 detecta esos directorios, lee el campo `omp.extensions` de su `package.json` y carga directamente los archivos TypeScript de la extensión.

### Verificar la instalación

```bash
# Iniciar OMP y ver las extensiones cargadas
omp /extensions

# O revisar el directorio
ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-*
```

---

## Método 4: Cargar una sola vez desde el código fuente

```bash
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
omp -e /path/to/omp-provider-capabilities/packages/claude-code/src/index.ts
```

---

## Cómo OMPv1 carga las extensiones

OMPv1 encuentra las extensiones por **4 vías**:

| Prioridad | Origen | Ejemplo |
|---|---|---|
| 1 | Detección automática (usuario) | `~/.omp/agent/extensions/` |
| 2 | Detección automática (proyecto) | `<cwd>/.omp/extensions/` |
| 3 | Plugins instalados | `~/.omp/plugins/node_modules/` |
| 4 | Opción explícita de la CLI | `omp -e /path/to/extension.ts` |

Por cada directorio que encuentra, OMPv1:
1. Lee `package.json` → el arreglo `omp.extensions` (o `pi.extensions` en paquetes antiguos)
2. Carga cada entrada como módulo TypeScript con Bun
3. Llama a la función factory exportada y le pasa la `ExtensionAPI`

**No hace falta compilar**: Bun ejecuta TypeScript de forma nativa.

---

## Requisitos del sistema

### Obligatorios
- **OMPv1** — Instalado y funcionando (`omp --version`)
- **Node.js 20+** o **Bun** — Para ejecutar TypeScript

### Opcionales (para los adaptadores de harness)
- **CLI o SDK de los harnesses** — Los ejecutables o los SDK peer de cada harness (Claude Code, Codex, `dsh`, `grok`, etc.)

### Requisitos de cada harness

| Paquete de harness | Requisito |
|---|---|
| `claude-code` | `@anthropic-ai/claude-agent-sdk` / Claude Code (+ `ANTHROPIC_API_KEY`) |
| `codex` | `@openai/codex-sdk` |
| `google-adk` | `@google/adk` (+ `GOOGLE_GENAI_API_KEY`) |
| `copilot` | `@microsoft/copilot-sdk` |
| `muse-code-harness` | `@muse-code/sdk` (+ CLI `muse`) |
| `opencode-harness` | `@opencode/sdk` |
| `grok-build` | CLI `grok` (ACP por stdio) |
| `dsh` | CLI `dsh` (ACP por stdio) |
| `kimi-code` | CLI `kimi` (ACP por stdio) |
| `kiro-harness` | `kiro-cli` (ACP por stdio) |
| `kilo-code` | CLI `kilo` (ACP por stdio) |
| `mistral-vibe` | `vibe-acp` (ACP de Mistral Vibe) |

Los SDK de `claude-code`, `codex`, `copilot`, `muse-code-harness` y `opencode-harness` se instalan aparte. Primero entra con `cd ~/.omp/plugins` y luego corre `npm install <sdk>`; si lo haces en otro directorio, el plugin no los encuentra. `@google/adk` se instala con su paquete.

---

## Configuración

### Configuración por usuario

```yaml
# ~/.omp/agent/config.yml
extensions:
  - ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic
  - ~/.omp/agent/extensions/@omp-provider-capabilities-claude-code
```

### Configuración por proyecto

```yaml
# .omp/config.yml
extensions:
  - ./extensions/@omp-provider-capabilities-anthropic
```

### Opción de la CLI

```bash
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

### Idioma

Los paquetes pueden mostrar los nombres de sus herramientas, los mensajes breves de estado y los avisos en tu idioma. Por defecto usan inglés. Reinicia OMP después de cambiarlo:

```yaml
# ~/.omp/agent/config.yml
ompProviderCapabilities:
  ui:
    language: es
```

`language` puede ser `es`, `pt`, `pt-br`, `zh`, `ja`, `ko`, `de` o `tr`. `auto` usa el idioma de tu terminal (`LC_ALL`, `LC_MESSAGES` o `LANG`). La variable de entorno `OMP_PROVIDER_CAPABILITIES_UI_LANGUAGE` hace lo mismo. Las pantallas de OMP, las descripciones de los ajustes, las instrucciones para el modelo, los resultados de los lotes y los errores de un proveedor siguen en inglés.

¿Falta tu idioma? [Pídelo](https://github.com/blyzer/omp-provider-capabilities/issues/new?template=language_request.yml).

---

## Solución de problemas

### La extensión no carga

1. Confirma que OMP encuentra la extensión:
   ```bash
   omp /extensions
   ```
2. Verifica que el enlace simbólico o la ruta estén bien:
   ```bash
   ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic/
   ```
3. Revisa el manifiesto `omp.extensions`:
   ```bash
   cat ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic/package.json | grep -A2 extensions
   ```
4. Confirma que el módulo exporta `export default function (pi) { … }`. Las librerías `core` y `harness` no lo hacen, y es a propósito.

### Errores de TypeScript

OMPv1 carga los archivos `.ts` directamente con Bun. Si te salen errores de TypeScript, asegúrate de que:
- Tu instalación de OMP cumple con la dependencia peer `@oh-my-pi/pi-coding-agent`
- El archivo de la extensión exporta una función por defecto

### No aparece el harness

El adaptador busca el ejecutable de la CLI en el PATH (adaptadores ACP) o el SDK peer opcional. Compruébalo así:
```bash
which claude  # Para Claude Code
which codex   # Para Codex
which dsh     # Para DSH
```

---

## Desinstalar

### Plugins del marketplace
```bash
omp plugin uninstall anthropic@omp-provider-capabilities
omp plugin uninstall claude-code@omp-provider-capabilities
```

### Paquetes de npm
```bash
cd ~/.omp/plugins
npm uninstall @omp-provider-capabilities/anthropic @omp-provider-capabilities/claude-code
```

### Extensiones con enlace simbólico
```bash
rm -rf ~/.omp/agent/extensions/@omp-provider-capabilities-*
```
