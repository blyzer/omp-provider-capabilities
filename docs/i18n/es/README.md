# OMP Provider Capabilities

**Agentes externos de OMP** para OMPv1: harnesses basados en el SDK o el ACP oficial de cada fabricante, API de procesamiento **por lotes** (batch) de los proveedores y **herramientas de servidor** del fabricante (Advisor Tool de Anthropic, herramientas alojadas de OpenAI, xAI y Mistral, entre otras). Siempre que OMPv1 ya ofrece algo de forma nativa (Watchdog Advisor, web_search, autenticación, catálogo, Antigravity y caché de prompts del chat), se prefiere esa opción. La decisión se toma **caso por caso para cada proveedor** y está documentada en [`docs/research/provider-capabilities/19-native-first-cutover.md`](../../research/provider-capabilities/19-native-first-cutover.md).

**31 paquetes en el repositorio** · **20 extensiones promocionadas e instalables** · **bibliotecas core + harness** · **pruebas con `bun test`**

## Paquetes

### Infraestructura central

| Paquete | Descripción |
|---|---|
| [`@omp-provider-capabilities/core`](packages/core.md) | Infraestructura compartida: máquina de estados para lotes, persistencia, elegibilidad, registro de capacidades, SDK oficial de MCP y detección automática de ajustes |
| [`@omp-provider-capabilities/harness`](packages/harness.md) | Infraestructura compartida para harnesses: contrato del driver, tipos, gestión de sesiones, cliente del protocolo ACP y transporte JSON-RPC |

### Paquetes de proveedores (17)

| Paquete | Descripción |
|---|---|
| [`@omp-provider-capabilities/anthropic`](packages/anthropic.md) | Anthropic: lotes, Advisor Tool / Tool Search / Programmatic Tools (HTTP directo) y wrapper del Agent SDK |
| [`@omp-provider-capabilities/openai`](packages/openai.md) | OpenAI: API de lotes, herramientas de servidor y wrapper del Agent SDK |
| [`@omp-provider-capabilities/xai`](packages/xai.md) | xAI: API de lotes, herramientas agénticas y wrapper del Agent SDK |
| [`@omp-provider-capabilities/openrouter`](packages/openrouter.md) | OpenRouter: API de lotes, herramientas de servidor y wrapper del Agent SDK |
| [`@omp-provider-capabilities/qwen`](packages/qwen.md) | Qwen/Alibaba: API de lotes (compatible con OpenAI) y wrapper del Agent SDK |
| [`@omp-provider-capabilities/together`](packages/together.md) | Together AI: API de lotes (compatible con OpenAI) y wrapper del Agent SDK |
| [`@omp-provider-capabilities/mistral`](packages/mistral.md) | Mistral: API de lotes, Agents API y wrapper del Agent SDK |
| [`@omp-provider-capabilities/cloudflare`](packages/cloudflare.md) | Cloudflare Workers AI: lotes asíncronos (basados en colas) y wrapper del Agent SDK |
| [`@omp-provider-capabilities/anonymous-providers`](packages/anonymous-providers.md) | Modelos gratuitos que no requieren cuenta (modelos gratuitos de Kilo, AI Horde). Cada uno permanece desactivado hasta que lo actives |
| [`google`](packages/google.md) … [`junie`](packages/junie.md) | **No promocionados**: OMPv1 ya los incluye en su catálogo y admite su streaming; consulta el [documento native-first](../../research/provider-capabilities/19-native-first-cutover.md) |

### Adaptadores de harness (12)

Cada adaptador de harness se instala por separado y registra sus herramientas de OMP automáticamente. Instala solo los que necesites.

Todos los paquetes de harness promocionados registran tres herramientas de OMP:
- **`*_spawn`**: inicia una sesión nueva
- **`*_status`**: consulta el estado de la sesión y devuelve la respuesta del agente cuando termina
- **`*_cancel`**: cancela una sesión en curso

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

Antigravity no tiene paquete aquí porque OMPv1 lo admite de forma nativa.

## Instalación en OMPv1

Cada paquete es una extensión independiente de OMPv1. Instala solo lo que necesites:

```bash
# Instalar un paquete de proveedor (API de lotes + herramientas de servidor)
omp plugin install @omp-provider-capabilities/anthropic

# Instalar un adaptador de harness (paquete independiente)
omp plugin install @omp-provider-capabilities/claude-code

# Instalar desde el catálogo del marketplace en GitHub
omp plugin marketplace add blyzer/omp-provider-capabilities
omp plugin install anthropic@omp-provider-capabilities

# Enlazar una copia local
omp plugin link /path/to/omp-provider-capabilities/packages/anthropic

# O crear symlinks de todos los paquetes instalables para desarrollo local
bash scripts/install.sh user

# Cargar desde el código fuente (una sola ejecución)
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

`core` y `harness` son **bibliotecas** (no tienen una función factory de extensión). Instala los paquetes de proveedores o adaptadores, que dependen de ellas.

### Cómo detecta OMPv1 la extensión

OMPv1 busca lo siguiente en los directorios de extensiones:
1. `package.json` con el manifiesto `omp.extensions` → usa las entradas declaradas
2. `index.ts` o `index.js` → lo carga como punto de entrada

Cada paquete de `packages/` es una extensión independiente que OMP carga por separado.

### Verificar la instalación

Después de instalar, comprueba que la extensión se haya cargado:

```
/extensions
```

Deberías ver entradas de los paquetes de `omp-provider-capabilities`.

## Requisitos del sistema

- **OMPv1**: la extensión se ejecuta dentro del runtime de extensiones de OMPv1
- **Node.js 20+** o **Bun**: para desarrollo y compilación
- **TypeScript 5.6+**: para la verificación de tipos

## Funciones principales

### Ejecución por lotes

Envía solicitudes a las API de lotes de los proveedores, consulta su avance y recupera los resultados (con hasta un 50% de reducción de costos):

| Proveedor | Paquete | Descuento | Protocolo |
|---|---|---|---|
| Anthropic | `anthropic` | 50% | Message Batches API |
| OpenAI | `openai` | 50% | Batch API |
| xAI | `xai` | 20% | Archivo JSONL, API de lotes de xAI |
| OpenRouter | `openrouter` | Normalmente 50% | Solicitudes en línea, API de lotes de OpenRouter |
| Qwen | `qwen` | 50% | Lotes compatibles con OpenAI |
| Together AI | `together` | Ninguno para modelos de chat | Archivo JSONL, API de lotes de Together |
| Mistral | `mistral` | 50% | Archivo JSONL, API de trabajos por lotes |
| Cloudflare | `cloudflare` | N/D | Asíncrono, basado en colas |

Cada paquete registra dos herramientas:

- `<provider>_batch_submit` envía las solicitudes y devuelve un id de trabajo. Todos los proveedores, salvo Anthropic y xAI, ejecutan un solo modelo por lote.
- `<provider>_batch_job` recibe una acción en `action`: `list`, `status`, `results` o `cancel`. Los lotes cancelados o vencidos conservan los resultados parciales cuando el proveedor los devuelve; OpenRouter no devuelve ninguno para un lote cancelado, a menos que lo haya ejecutado OpenAI.

Los trabajos, incluidos los prompts y los resultados, se guardan en `.batch-store.json`, en el directorio de trabajo. No incluyas ese archivo en el control de versiones.

Todos los clientes de lotes comparten la misma máquina de estados, la persistencia duradera en JSON y el evaluador de elegibilidad de `core`.

### Harnesses con SDK o ACP del fabricante

Los adaptadores de harness envuelven **SDK oficiales o CLI con ACP de los fabricantes**. No sustituyen a los proveedores de chat de OMPv1.

| Fabricante | Interfaz oficial | Paquete de harness |
|---|---|---|
| Anthropic | `@anthropic-ai/claude-agent-sdk` | `@omp-provider-capabilities/claude-code` |
| OpenAI Codex | `@openai/codex-sdk` | `@omp-provider-capabilities/codex` |
| Google ADK | `@google/adk` | `@omp-provider-capabilities/google-adk` |
| Microsoft | `@microsoft/copilot-sdk` | `@omp-provider-capabilities/copilot` |
| Meta Muse | `@muse-code/sdk` | `@omp-provider-capabilities/muse-code-harness` |
| OpenCode | `@opencode/sdk` | `@omp-provider-capabilities/opencode-harness` |
| xAI / DeepSeek / Kimi / Kiro / Kilo / Mistral Vibe | CLI con ACP del fabricante | `grok-build`, `dsh`, `kimi-code`, `kiro-harness`, `kilo-code`, `mistral-vibe` |
| Google Antigravity | **Nativo de OMPv1** (no está en este repositorio) | — |

Los SDK importados son dependencias peer opcionales, salvo `@google/adk`, que se instala con su paquete. Instala los opcionales con `npm install` dentro de `~/.omp/plugins`.

### Adaptadores del protocolo ACP

El paquete `harness` proporciona un cliente ACP (Agent Client Protocol) compartido. Cada harness basado en ACP es un paquete independiente:

| Paquete de harness | Comando | Protocolo |
|---|---|---|
| `@omp-provider-capabilities/grok-build` | `grok agent stdio` | ACP (stdio) |
| `@omp-provider-capabilities/dsh` | `dsh acp` | ACP (stdio) |
| `@omp-provider-capabilities/kimi-code` | `kimi acp` | ACP (stdio) |
| `@omp-provider-capabilities/kiro-harness` | `kiro-cli acp` | ACP (stdio) |
| `@omp-provider-capabilities/kilo-code` | `kilo acp` | ACP (stdio) |
| `@omp-provider-capabilities/mistral-vibe` | `vibe-acp` | ACP (stdio) |

ACP requiere una conexión stdio activa: está pensado para integrarse con IDE y herramientas, no para ejecuciones desvinculadas. Las alternativas en modo headless se describen en la [página de `harness`](packages/harness.md).

### SDK oficial de MCP

El paquete `core` usa el `@modelcontextprotocol/sdk` oficial (v1.32.2), con transportes stdio, SSE y HTTP, además de seguridad de tipos con Zod.

### Detección automática de ajustes

La mayoría de los paquetes declaran `omp.settings` en su `package.json`. La interfaz de ajustes de plugins de OMPv1 (⌘,) los muestra automáticamente. El archivo `settings-registry.ts` de core permite acceder a ellos por código, para comandos de barra y configuración entre paquetes. Poner `*.enabled` en `false` quita las herramientas correspondientes la próxima vez que inicies OMP. El orden de prioridad es: variables de entorno `OMP_PROVIDER_CAPABILITIES_<PAQUETE>_<AJUSTE>`, el `.omp/plugin-overrides.json` del proyecto, los ajustes de plugins de OMP y `ompProviderCapabilities.<paquete>` en `config.yml`. `batch.enabled` y `harness.enabled`, directamente bajo `ompProviderCapabilities`, apagan todos los paquetes de ese tipo. `anonymous.<name>.enabled` no aparece en esa interfaz, así que defínelo en `config.yml` o con una variable de entorno.

### Bucles de agente para tu propio código

Los paquetes de proveedores exportan clases como `DeepSeekAgentSDK`, que ejecutan un bucle de varios turnos con llamadas a herramientas. Las llamadas, los resultados y el razonamiento se devuelven al proveedor en su propio formato, y `result.history` puede pasarse a la siguiente ejecución, incluso con otro proveedor. Kiro, Junie y Devin no tienen una API de chat pública, por lo que sus clases informan que no están disponibles.

## Cobertura por proveedor

| Proveedor | Paquete de proveedor | Lotes | Herramientas de servidor | Agent SDK | Paquete de harness |
|---|---|---|---|---|---|
| Anthropic | `anthropic` | ✓ | Advisor Tool, Tool Search, Programmatic Tools (Watchdog = nativo de OMP) | harness | `claude-code` |
| OpenAI | `openai` | ✓ | Code Interpreter / File Search | harness | `codex` |
| xAI | `xai` | ✓ | Agénticas (sin búsqueda) | harness | `grok-build` |
| OpenRouter | `openrouter` | ✓ | centrado en lotes | — | — |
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

Las pruebas se ejecutan sin credenciales reales de ninguna API (`bun test`).

| Archivo de pruebas | Cobertura |
|---|---|
| `packages/core/tests/*.test.ts` | Máquina de estados de lotes, persistencia, elegibilidad y capacidades |
| `packages/harness/tests/harness.test.ts` | Contrato del driver, tipos y gestor de sesiones |
| `packages/harness/tests/protocol/acp.test.ts` | Cliente del protocolo ACP y transporte JSON-RPC |
| `packages/claude-code/tests/*.test.ts` | Adaptador de harness para Claude Code |
| `packages/codex/tests/*.test.ts` | Harness de Codex (`@openai/codex-sdk`) |
| `packages/google-adk/tests/*.test.ts` | Harness de Google ADK |
| `tests/agent-loops.test.ts` | Llamadas a herramientas y resultados que devuelven los agentes por HTTP directo |
| `tests/anonymous-providers*.test.ts` | Proveedores de activación voluntaria que no requieren cuenta |
| `packages/muse-code-harness/tests/*.test.ts` | Adaptador de harness para Muse Code |
| `packages/grok-build/tests/*.test.ts` | Adaptador ACP para Grok Build |
| `packages/copilot/tests/*.test.ts` | Adaptador de harness para Copilot |

## Documentación

- [Matriz de capacidades](../../research/provider-capabilities/CAPABILITY_MATRIX.md): análisis completo de las capacidades de cada proveedor (en inglés)
- [Arquitectura modular](../../research/provider-capabilities/MODULAR_ARCHITECTURE.md): estructura y diseño de los paquetes (en inglés)
- [Guía de instalación](INSTALLATION.md): instrucciones de instalación detalladas
- [Documentación traducida (i18n)](../README.md): español (es, es-do), portugués (pt, pt-br), chino (zh), japonés (ja), coreano (ko), alemán (de) y turco (tr)

## Contribuir

Consulta [CONTRIBUTING.md](../../../CONTRIBUTING.md) (en inglés). Comunica los problemas de seguridad [en privado](../../../SECURITY.md), no en una issue.

## Licencia

[MIT](../../../LICENSE)
