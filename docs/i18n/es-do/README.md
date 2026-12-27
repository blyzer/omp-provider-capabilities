# OMP Provider Capabilities

**Agentes externos de OMP** para OMPv1: harnesses con el SDK o el ACP de cada fabricante, más las API de **batch** de los proveedores y las **herramientas de servidor** de los fabricantes (Advisor Tool de Anthropic, herramientas alojadas de OpenAI/xAI/Mistral, …). Cuando OMPv1 ya trae algo de forma nativa, se usa lo nativo: Watchdog Advisor, web_search, autenticación, catálogo, Antigravity y caché de prompts del chat. La decisión se toma **caso por caso con cada proveedor** y está documentada en [`docs/research/provider-capabilities/19-native-first-cutover.md`](../../research/provider-capabilities/19-native-first-cutover.md).

**31 paquetes en el repositorio** · **20 extensiones instalables promocionadas** · **librerías core + harness** · **pruebas con `bun test`**

## Paquetes

### Infraestructura base

| Paquete | Descripción |
|---|---|
| [`@omp-provider-capabilities/core`](packages/core.md) | Infraestructura compartida: máquina de estados de batch, persistencia, elegibilidad, registro de capacidades, SDK oficial de MCP y detección automática de ajustes |
| [`@omp-provider-capabilities/harness`](packages/harness.md) | Infraestructura compartida de los harnesses: contrato del driver, tipos, manejo de sesiones, cliente del protocolo ACP y transporte JSON-RPC |

### Paquetes de proveedores (17)

| Paquete | Descripción |
|---|---|
| [`@omp-provider-capabilities/anthropic`](packages/anthropic.md) | Anthropic: batch, Advisor Tool / Tool Search / Programmatic Tools (HTTP directo) y wrapper de Agent SDK |
| [`@omp-provider-capabilities/openai`](packages/openai.md) | OpenAI: API de batch, herramientas del lado del servidor y wrapper de Agent SDK |
| [`@omp-provider-capabilities/xai`](packages/xai.md) | xAI: API de batch, herramientas agénticas y wrapper de Agent SDK |
| [`@omp-provider-capabilities/openrouter`](packages/openrouter.md) | OpenRouter: API de batch, herramientas de servidor y wrapper de Agent SDK |
| [`@omp-provider-capabilities/qwen`](packages/qwen.md) | Qwen/Alibaba: API de batch (compatible con OpenAI) y wrapper de Agent SDK |
| [`@omp-provider-capabilities/together`](packages/together.md) | Together AI: API de batch (compatible con OpenAI) y wrapper de Agent SDK |
| [`@omp-provider-capabilities/mistral`](packages/mistral.md) | Mistral: API de batch, Agents API y wrapper de Agent SDK |
| [`@omp-provider-capabilities/cloudflare`](packages/cloudflare.md) | Cloudflare Workers AI: batch asíncrono (por cola) y wrapper de Agent SDK |
| [`@omp-provider-capabilities/anonymous-providers`](packages/anonymous-providers.md) | Modelos gratis que no piden cuenta (modelos gratis de Kilo, AI Horde). Cada uno viene apagado hasta que tú lo prendas |
| [`google`](packages/google.md) … [`junie`](packages/junie.md) | **No promocionados**: OMPv1 ya los tiene en su catálogo y maneja su streaming; mira el [documento native-first](../../research/provider-capabilities/19-native-first-cutover.md) |

### Adaptadores de harness (12)

Cada adaptador se instala por separado y registra sus herramientas de OMP automáticamente. Instala solo los que te hagan falta.

Todos los harnesses promocionados registran tres herramientas de OMP:
- **`*_spawn`** — Inicia una sesión nueva
- **`*_status`** — Consulta el estado de la sesión y devuelve la respuesta del agente cuando termina
- **`*_cancel`** — Cancela una sesión en curso

| Paquete | SDK/Protocolo | Herramientas de OMP |
|---|---|---|
| [`@omp-provider-capabilities/claude-code`](packages/claude-code.md) | `@anthropic-ai/claude-agent-sdk` | `claude_code_spawn`, `claude_code_status`, `claude_code_cancel` |
| [`@omp-provider-capabilities/codex`](packages/codex.md) | `@openai/codex-sdk` | `codex_spawn`, `codex_status`, `codex_cancel` |
| [`@omp-provider-capabilities/google-adk`](packages/google-adk.md) | `@google/adk` | `google_adk_spawn`, `google_adk_status`, `google_adk_cancel` |
| [`@omp-provider-capabilities/copilot`](packages/copilot.md) | `@microsoft/copilot-sdk` | `copilot_spawn`, `copilot_status`, `copilot_cancel` |
| [`@omp-provider-capabilities/muse-code-harness`](packages/muse-code-harness.md) | `@muse-code/sdk` (MSP) | `muse_code_spawn`, `muse_code_status`, `muse_code_cancel` |
| [`@omp-provider-capabilities/opencode-harness`](packages/opencode-harness.md) | `@opencode/sdk` | `opencode_spawn`, `opencode_status`, `opencode_cancel` |
| [`@omp-provider-capabilities/grok-build`](packages/grok-build.md) | Cliente ACP compartido | `grok_build_spawn`, `grok_build_status`, `grok_build_cancel` |
| [`@omp-provider-capabilities/dsh`](packages/dsh.md) | Cliente ACP compartido | `dsh_spawn`, `dsh_status`, `dsh_cancel` |
| [`@omp-provider-capabilities/kimi-code`](packages/kimi-code.md) | Cliente ACP compartido | `kimi_code_spawn`, `kimi_code_status`, `kimi_code_cancel` |
| [`@omp-provider-capabilities/kiro-harness`](packages/kiro-harness.md) | Cliente ACP compartido | `kiro_spawn`, `kiro_status`, `kiro_cancel` |
| [`@omp-provider-capabilities/kilo-code`](packages/kilo-code.md) | Cliente ACP compartido | `kilo_code_spawn`, `kilo_code_status`, `kilo_code_cancel` |
| [`@omp-provider-capabilities/mistral-vibe`](packages/mistral-vibe.md) | `vibe-acp` (Mistral Vibe) | `mistral_vibe_spawn`, `mistral_vibe_status`, `mistral_vibe_cancel` |

Antigravity no tiene paquete aquí porque OMPv1 lo soporta de forma nativa.

## Instalación en OMPv1

Cada paquete es una extensión independiente de OMPv1. Instala solo lo que te haga falta:

```bash
# Instalar un paquete de proveedor (API de batch + herramientas del lado del servidor)
omp plugin install @omp-provider-capabilities/anthropic

# Instalar un adaptador de harness (paquete independiente)
omp plugin install @omp-provider-capabilities/claude-code

# Instalar desde el catálogo del marketplace en GitHub
omp plugin marketplace add blyzer/omp-provider-capabilities
omp plugin install anthropic@omp-provider-capabilities

# Enlazar una copia local
omp plugin link /path/to/omp-provider-capabilities/packages/anthropic

# O crear enlaces simbólicos de todos los paquetes instalables para desarrollo local
bash scripts/install.sh user

# Cargar desde el código fuente (una sola ejecución)
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

`core` y `harness` son **librerías** (no tienen factory de extensión). Instala los paquetes de proveedores o adaptadores: ellos ya dependen de esas librerías.

### Cómo OMPv1 detecta la extensión

OMPv1 revisa los directorios de extensiones buscando:
1. Un `package.json` con el manifiesto `omp.extensions` → usa las entradas declaradas
2. Un `index.ts` o `index.js` → lo carga como punto de entrada

Cada paquete de `packages/` es una extensión independiente que OMP carga por separado.

### Verificar la instalación

Después de instalar, confirma que la extensión cargó:

```
/extensions
```

Deben salirte entradas de los paquetes de `omp-provider-capabilities`.

## Requisitos del sistema

- **OMPv1** — La extensión corre dentro del runtime de extensiones de OMPv1
- **Node.js 20+** o **Bun** — Para desarrollar y compilar
- **TypeScript 5.6+** — Para verificar los tipos

## Funciones principales

### Ejecución por batch

Envía trabajos a las API de batch de los proveedores, consulta su estado y recoge los resultados (con hasta un 50% de ahorro):

| Proveedor | Paquete | Descuento | Protocolo |
|---|---|---|---|
| Anthropic | `anthropic` | 50% | Message Batches API |
| OpenAI | `openai` | 50% | Batch API |
| xAI | `xai` | 20% | Archivo JSONL, API de batch de xAI |
| OpenRouter | `openrouter` | Normalmente 50% | Solicitudes en línea, API de batch de OpenRouter |
| Qwen | `qwen` | 50% | Batch compatible con OpenAI |
| Together AI | `together` | Ninguno en modelos de chat | Archivo JSONL, API de batch de Together |
| Mistral | `mistral` | 50% | Archivo JSONL, API de trabajos de batch |
| Cloudflare | `cloudflare` | N/A | Asíncrono, por cola |

Cada paquete registra dos herramientas:

- `<provider>_batch_submit` envía las solicitudes y devuelve el id del trabajo. Todos los proveedores, menos Anthropic y xAI, usan un solo modelo por batch.
- `<provider>_batch_job` recibe un `action`: `list`, `status`, `results` o `cancel`. Los batches cancelados o vencidos conservan los resultados parciales cuando el proveedor los devuelve; OpenRouter no devuelve ninguno de un batch cancelado, a menos que lo haya ejecutado OpenAI.

Los trabajos, con sus prompts y resultados, se guardan en `.batch-store.json` dentro del directorio de trabajo. Deja ese archivo fuera del control de versiones.

Todos los clientes de batch comparten la misma máquina de estados, la persistencia duradera en JSON y el evaluador de elegibilidad de `core`.

### Harnesses con SDK del fabricante / ACP

Los adaptadores de harness envuelven **SDK oficiales de los fabricantes o CLI con ACP**. No reemplazan a los proveedores de chat de OMPv1.

| Fabricante | Vía oficial | Paquete de harness |
|---|---|---|
| Anthropic | `@anthropic-ai/claude-agent-sdk` | `@omp-provider-capabilities/claude-code` |
| OpenAI Codex | `@openai/codex-sdk` | `@omp-provider-capabilities/codex` |
| Google ADK | `@google/adk` | `@omp-provider-capabilities/google-adk` |
| Microsoft | `@microsoft/copilot-sdk` | `@omp-provider-capabilities/copilot` |
| Meta Muse | `@muse-code/sdk` | `@omp-provider-capabilities/muse-code-harness` |
| OpenCode | `@opencode/sdk` | `@omp-provider-capabilities/opencode-harness` |
| xAI / DeepSeek / Kimi / Kiro / Kilo / Mistral Vibe | CLI con ACP del fabricante | `grok-build`, `dsh`, `kimi-code`, `kiro-harness`, `kilo-code`, `mistral-vibe` |
| Google Antigravity | **Nativo de OMPv1** (no está en este repositorio) | — |

Los SDK son dependencias peer opcionales, menos `@google/adk`, que se instala con su paquete. Los opcionales se instalan con `npm install` dentro de `~/.omp/plugins`.

### Adaptadores del protocolo ACP

El paquete `harness` trae un cliente compartido de ACP (Agent Client Protocol). Cada harness que usa ACP es un paquete aparte:

| Paquete de harness | Comando | Protocolo |
|---|---|---|
| `@omp-provider-capabilities/grok-build` | `grok agent stdio` | ACP (stdio) |
| `@omp-provider-capabilities/dsh` | `dsh acp` | ACP (stdio) |
| `@omp-provider-capabilities/kimi-code` | `kimi acp` | ACP (stdio) |
| `@omp-provider-capabilities/kiro-harness` | `kiro-cli acp` | ACP (stdio) |
| `@omp-provider-capabilities/kilo-code` | `kilo acp` | ACP (stdio) |
| `@omp-provider-capabilities/mistral-vibe` | `vibe-acp` | ACP (stdio) |

ACP necesita una conexión stdio activa: está hecho para integrarse con IDE y herramientas, no para ejecuciones desacopladas. Las alternativas en modo headless están en [`packages/harness.md`](packages/harness.md).

### SDK oficial de MCP

El paquete `core` usa el `@modelcontextprotocol/sdk` oficial (v1.32.2) con transportes stdio, SSE y HTTP, además de tipado seguro con Zod.

### Detección automática de ajustes

La mayoría de los paquetes declaran `omp.settings` en su `package.json`, y la interfaz de ajustes de plugins de OMPv1 (⌘,) los muestra automáticamente. El `settings-registry.ts` de core permite acceder a ellos desde el código, para comandos de barra y para configurar varios paquetes a la vez. Poner `*.enabled` en `false` quita esas herramientas la próxima vez que inicies OMP. Manda primero la variable de entorno `OMP_PROVIDER_CAPABILITIES_<PAQUETE>_<AJUSTE>`, luego el `.omp/plugin-overrides.json` del proyecto, después los ajustes de plugins de OMP y al final `ompProviderCapabilities.<paquete>` en `config.yml`. `batch.enabled` y `harness.enabled`, directamente bajo `ompProviderCapabilities`, apagan todos los paquetes de ese tipo. `anonymous.<name>.enabled` no sale en esa interfaz: ponlo en `config.yml` o en una variable de entorno.

### Bucles de agente para tu propio código

Los paquetes de proveedores exportan clases como `DeepSeekAgentSDK`, que ejecutan un bucle de varios turnos con llamadas a herramientas. Las llamadas, los resultados y el razonamiento vuelven al proveedor en su propio formato, y puedes pasar `result.history` a la próxima ejecución, incluso con otro proveedor. Kiro, Junie y Devin no tienen una API pública de chat, así que sus clases informan que no están disponibles.

## Cobertura por proveedor

| Proveedor | Paquete de proveedor | Batch | Herramientas de servidor | Agent SDK | Paquete de harness |
|---|---|---|---|---|---|
| Anthropic | `anthropic` | ✓ | Advisor Tool, Tool Search, Programmatic Tools (Watchdog = nativo de OMP) | harness | `claude-code` |
| OpenAI | `openai` | ✓ | Code Interpreter / File Search | harness | `codex` |
| xAI | `xai` | ✓ | Agénticas (sin búsqueda) | harness | `grok-build` |
| OpenRouter | `openrouter` | ✓ | enfocado en batch | — | — |
| Qwen | `qwen` | ✓ | — | — | — |
| Together AI | `together` | ✓ | — | — | — |
| Mistral | `mistral` | ✓ | Agents API | — | — |
| Cloudflare | `cloudflare` | ✓ asíncrono | — | — | — |
| Microsoft | — | — | — | harness | `copilot` |
| Meta Muse | — | — | — | harness | `muse-code-harness` |
| OpenCode | — | — | — | harness | `opencode-harness` |
| DeepSeek DSH | — | — | — | ACP | `dsh` |
| Kimi Code | — | — | — | ACP | `kimi-code` |
| Kiro | — | — | — | ACP | `kiro-harness` |
| Kilo Code | — | — | — | ACP | `kilo-code` |
| Mistral Vibe | — | — | — | ACP (`vibe-acp`) | `mistral-vibe` |
| Google ADK | — | — | — | harness | `google-adk` |
| Google Antigravity | — | — | — | **Nativo de OMP** | — |

## Pruebas

```bash
bun install
bun test
```

Las pruebas corren sin credenciales reales de ninguna API (`bun test`).

| Archivo de prueba | Qué cubre |
|---|---|
| `packages/core/tests/*.test.ts` | Máquina de estados de batch, persistencia, elegibilidad, capacidades |
| `packages/harness/tests/harness.test.ts` | Contrato del driver, tipos, gestor de sesiones |
| `packages/harness/tests/protocol/acp.test.ts` | Cliente del protocolo ACP, transporte JSON-RPC |
| `packages/claude-code/tests/*.test.ts` | Adaptador de harness de Claude Code |
| `packages/codex/tests/*.test.ts` | Harness de Codex (`@openai/codex-sdk`) |
| `packages/google-adk/tests/*.test.ts` | Harness de Google ADK |
| `tests/agent-loops.test.ts` | Llamadas a herramientas y resultados que los agentes por HTTP directo le devuelven al proveedor |
| `tests/anonymous-providers*.test.ts` | Proveedores opcionales que no piden cuenta |
| `packages/muse-code-harness/tests/*.test.ts` | Adaptador de harness de Muse Code |
| `packages/grok-build/tests/*.test.ts` | Adaptador ACP de Grok Build |
| `packages/copilot/tests/*.test.ts` | Adaptador de harness de Copilot |

## Documentación

- [Matriz de capacidades](../../research/provider-capabilities/CAPABILITY_MATRIX.md) — Análisis completo de las capacidades de cada proveedor (en inglés)
- [Arquitectura modular](../../research/provider-capabilities/MODULAR_ARCHITECTURE.md) — Estructura y diseño de los paquetes (en inglés)
- [Guía de instalación](INSTALLATION.md) — Instrucciones detalladas de instalación
- [Documentación i18n](../README.md) — Traducciones al español (es, es-do), portugués (pt, pt-br), chino (zh), japonés (ja), coreano (ko), alemán (de) y turco (tr)

## Contribuir

Mira [CONTRIBUTING.md](../../../CONTRIBUTING.md) (en inglés). Los problemas de seguridad repórtalos [en privado](../../../SECURITY.md), no en un issue.

## Licencia

[MIT](../../../LICENSE)
