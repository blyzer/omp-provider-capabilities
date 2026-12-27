# OMP Provider Capabilities

**Externe OMP-Agenten** für OMPv1: Harnesses auf Basis der SDKs und ACP-Schnittstellen der Hersteller, **Batch**-APIs der Provider und **Server-Tools** der Hersteller (Advisor Tool von Anthropic, gehostete Tools von OpenAI, xAI und Mistral und weitere). Was OMPv1 schon nativ kann (Watchdog Advisor, web_search, Authentifizierung, Katalog, Antigravity und Prompt-Cache im Chat), hat Vorrang. Das wird **für jeden Provider einzeln** entschieden und ist in [`docs/research/provider-capabilities/19-native-first-cutover.md`](../../research/provider-capabilities/19-native-first-cutover.md) dokumentiert.

**31 Pakete im Repository** · **20 installierbare Extensions im Marketplace** · **Bibliotheken core + harness** · **Tests mit `bun test`**

## Pakete

### Basisinfrastruktur

| Paket | Beschreibung |
|---|---|
| [`@omp-provider-capabilities/core`](packages/core.md) | Gemeinsame Infrastruktur: Zustandsautomat für Batches, Persistenz, Eignungsprüfung, Capability-Registry, offizielles MCP SDK und automatische Erkennung der Einstellungen |
| [`@omp-provider-capabilities/harness`](packages/harness.md) | Gemeinsame Infrastruktur für Harnesses: Driver-Vertrag, Typen, Sitzungsverwaltung, Client für das ACP-Protokoll und JSON-RPC-Transport |

### Provider-Pakete (17)

| Paket | Beschreibung |
|---|---|
| [`@omp-provider-capabilities/anthropic`](packages/anthropic.md) | Anthropic: Batch, Advisor Tool / Tool Search / Programmatic Tools (direkt per HTTP), Agent-SDK-Wrapper |
| [`@omp-provider-capabilities/openai`](packages/openai.md) | OpenAI: Batch-API, Server-Tools, Agent-SDK-Wrapper |
| [`@omp-provider-capabilities/xai`](packages/xai.md) | xAI: Batch-API, agentische Tools, Agent-SDK-Wrapper |
| [`@omp-provider-capabilities/openrouter`](packages/openrouter.md) | OpenRouter: Batch-API, Server-Tools, Agent-SDK-Wrapper |
| [`@omp-provider-capabilities/qwen`](packages/qwen.md) | Qwen/Alibaba: Batch-API (OpenAI-kompatibel), Agent-SDK-Wrapper |
| [`@omp-provider-capabilities/together`](packages/together.md) | Together AI: Batch-API (OpenAI-kompatibel), Agent-SDK-Wrapper |
| [`@omp-provider-capabilities/mistral`](packages/mistral.md) | Mistral: Batch-API, Agents API, Agent-SDK-Wrapper |
| [`@omp-provider-capabilities/cloudflare`](packages/cloudflare.md) | Cloudflare Workers AI: asynchrone Batches (über Queues), Agent-SDK-Wrapper |
| [`@omp-provider-capabilities/anonymous-providers`](packages/anonymous-providers.md) | Kostenlose Modelle, für die du kein Konto brauchst (kostenlose Kilo-Modelle, AI Horde). Jeder Provider bleibt aus, bis du ihn einschaltest |
| [`google`](packages/google.md) … [`junie`](packages/junie.md) | **Nicht im Marketplace**: OMPv1 hat diese Provider bereits im Katalog und streamt sie; siehe das [Native-first-Dokument](../../research/provider-capabilities/19-native-first-cutover.md) |

### Harness-Adapter (12)

Jeder Harness-Adapter lässt sich einzeln installieren und registriert seine OMP-Tools automatisch. Installiere nur, was du brauchst.

Jedes dieser Harness-Pakete registriert drei OMP-Tools:
- **`*_spawn`**: startet eine neue Sitzung
- **`*_status`**: fragt den Status der Sitzung ab und liefert die Antwort des Agenten, sobald er fertig ist
- **`*_cancel`**: bricht eine laufende Sitzung ab

| Paket | SDK/Protokoll | OMP-Tools |
|---|---|---|
| [`@omp-provider-capabilities/claude-code`](packages/claude-code.md) | `@anthropic-ai/claude-agent-sdk` | `claude_code_spawn`, `claude_code_status`, `claude_code_cancel` |
| [`@omp-provider-capabilities/codex`](packages/codex.md) | `@openai/codex-sdk` | `codex_spawn`, `codex_status`, `codex_cancel` |
| [`@omp-provider-capabilities/google-adk`](packages/google-adk.md) | `@google/adk` | `google_adk_spawn`, `google_adk_status`, `google_adk_cancel` |
| [`@omp-provider-capabilities/copilot`](packages/copilot.md) | `@microsoft/copilot-sdk` | `copilot_spawn`, `copilot_status`, `copilot_cancel` |
| [`@omp-provider-capabilities/muse-code-harness`](packages/muse-code-harness.md) | `@muse-code/sdk` (MSP) | `muse_code_spawn`, `muse_code_status`, `muse_code_cancel` |
| [`@omp-provider-capabilities/opencode-harness`](packages/opencode-harness.md) | `@opencode/sdk` | `opencode_spawn`, `opencode_status`, `opencode_cancel` |
| [`@omp-provider-capabilities/grok-build`](packages/grok-build.md) | Gemeinsamer ACP-Client | `grok_build_spawn`, `grok_build_status`, `grok_build_cancel` |
| [`@omp-provider-capabilities/dsh`](packages/dsh.md) | Gemeinsamer ACP-Client | `dsh_spawn`, `dsh_status`, `dsh_cancel` |
| [`@omp-provider-capabilities/kimi-code`](packages/kimi-code.md) | Gemeinsamer ACP-Client | `kimi_code_spawn`, `kimi_code_status`, `kimi_code_cancel` |
| [`@omp-provider-capabilities/kiro-harness`](packages/kiro-harness.md) | Gemeinsamer ACP-Client | `kiro_spawn`, `kiro_status`, `kiro_cancel` |
| [`@omp-provider-capabilities/kilo-code`](packages/kilo-code.md) | Gemeinsamer ACP-Client | `kilo_code_spawn`, `kilo_code_status`, `kilo_code_cancel` |
| [`@omp-provider-capabilities/mistral-vibe`](packages/mistral-vibe.md) | `vibe-acp` (Mistral Vibe) | `mistral_vibe_spawn`, `mistral_vibe_status`, `mistral_vibe_cancel` |

Für Antigravity gibt es hier kein Paket, weil OMPv1 es nativ unterstützt.

## Installation in OMPv1

Jedes Paket ist eine eigenständige OMPv1-Extension. Installiere nur, was du brauchst:

```bash
# Provider-Paket installieren (Batch-APIs + Server-Tools)
omp plugin install @omp-provider-capabilities/anthropic

# Harness-Adapter installieren (eigenständiges Paket)
omp plugin install @omp-provider-capabilities/claude-code

# Aus dem Marketplace-Katalog auf GitHub installieren
omp plugin marketplace add blyzer/omp-provider-capabilities
omp plugin install anthropic@omp-provider-capabilities

# Lokalen Checkout verlinken
omp plugin link /path/to/omp-provider-capabilities/packages/anthropic

# Oder für die lokale Entwicklung Symlinks auf alle installierbaren Pakete anlegen
bash scripts/install.sh user

# Aus dem Quellcode laden (nur für einen Aufruf)
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

`core` und `harness` sind **Bibliotheken** (ohne Factory-Funktion für Extensions). Installiere die Provider- oder Adapter-Pakete; sie bringen diese Bibliotheken als Abhängigkeit mit.

### Wie OMPv1 die Extension erkennt

OMPv1 durchsucht die Extension-Verzeichnisse nach:
1. `package.json` mit dem Manifest `omp.extensions` → verwendet die dort deklarierten Einträge
2. `index.ts` oder `index.js` → wird als Einstiegspunkt geladen

Jedes Paket in `packages/` ist eine eigenständige Extension, die OMP separat lädt.

### Installation prüfen

Prüfe nach der Installation, ob die Extension geladen wurde:

```
/extensions
```

Dort sollten Einträge der `omp-provider-capabilities`-Pakete stehen.

## Systemvoraussetzungen

- **OMPv1**: Die Extension läuft in der Extension-Runtime von OMPv1
- **Node.js 20+** oder **Bun**: für Entwicklung und Build
- **TypeScript 5.6+**: für die Typprüfung

## Hauptfunktionen

### Batch-Ausführung

Schicke Anfragen an die Batch-APIs der Provider, frage den Status ab und hole die Ergebnisse ab (bis zu 50 % günstiger):

| Provider | Paket | Rabatt | Protokoll |
|---|---|---|---|
| Anthropic | `anthropic` | 50 % | Message Batches API |
| OpenAI | `openai` | 50 % | Batch API |
| xAI | `xai` | 20 % | JSONL-Datei, Batch-API von xAI |
| OpenRouter | `openrouter` | In der Regel 50 % | Inline-Anfragen, Batch-API von OpenRouter |
| Qwen | `qwen` | 50 % | OpenAI-kompatibler Batch |
| Together AI | `together` | Keiner für Chatmodelle | JSONL-Datei, Batch-API von Together |
| Mistral | `mistral` | 50 % | JSONL-Datei, Batch-Jobs-API |
| Cloudflare | `cloudflare` | k. A. | Asynchron über Queues |

Jedes Paket registriert zwei Tools:

- `<provider>_batch_submit` sendet die Anfragen und gibt eine Auftrags-ID zurück. Außer bei Anthropic und xAI läuft pro Batch nur ein Modell.
- `<provider>_batch_job` erwartet eine `action`: `list`, `status`, `results` oder `cancel`. Bei abgebrochenen und abgelaufenen Batches bleiben Teilergebnisse erhalten, sofern der Provider sie zurückgibt; OpenRouter liefert für einen abgebrochenen Batch keine, es sei denn, OpenAI hat ihn ausgeführt.

Aufträge werden samt Prompts und Ergebnissen in `.batch-store.json` im Arbeitsverzeichnis gespeichert. Nimm diese Datei nicht in die Versionskontrolle auf.

Alle Batch-Clients nutzen denselben Zustandsautomaten, dieselbe dauerhafte JSON-Persistenz und dieselbe Eignungsprüfung aus `core`.

### Harnesses mit SDK oder ACP des Herstellers

Harness-Adapter kapseln **offizielle SDKs oder ACP-CLIs der Hersteller**. Sie ersetzen nicht die Chat-Provider von OMPv1.

| Hersteller | Offizielle Schnittstelle | Harness-Paket |
|---|---|---|
| Anthropic | `@anthropic-ai/claude-agent-sdk` | `@omp-provider-capabilities/claude-code` |
| OpenAI Codex | `@openai/codex-sdk` | `@omp-provider-capabilities/codex` |
| Google ADK | `@google/adk` | `@omp-provider-capabilities/google-adk` |
| Microsoft | `@microsoft/copilot-sdk` | `@omp-provider-capabilities/copilot` |
| Meta Muse | `@muse-code/sdk` | `@omp-provider-capabilities/muse-code-harness` |
| OpenCode | `@opencode/sdk` | `@omp-provider-capabilities/opencode-harness` |
| xAI / DeepSeek / Kimi / Kiro / Kilo / Mistral Vibe | ACP-CLI des Herstellers | `grok-build`, `dsh`, `kimi-code`, `kiro-harness`, `kilo-code`, `mistral-vibe` |
| Google Antigravity | **Nativ in OMPv1** (nicht in diesem Repository) | — |

Die importierten SDKs sind, wo es passt, optionale Peer-Dependencies.

### Adapter für das ACP-Protokoll

Das Paket `harness` stellt einen gemeinsamen ACP-Client (Agent Client Protocol) bereit. Jedes ACP-basierte Harness ist ein eigenes Paket:

| Harness-Paket | Befehl | Protokoll |
|---|---|---|
| `@omp-provider-capabilities/grok-build` | `grok agent stdio` | ACP (stdio) |
| `@omp-provider-capabilities/dsh` | `dsh acp` | ACP (stdio) |
| `@omp-provider-capabilities/kimi-code` | `kimi acp` | ACP (stdio) |
| `@omp-provider-capabilities/kiro-harness` | `kiro-cli acp` | ACP (stdio) |
| `@omp-provider-capabilities/kilo-code` | `kilo acp` | ACP (stdio) |
| `@omp-provider-capabilities/mistral-vibe` | `vibe-acp` | ACP (stdio) |

ACP braucht eine aktive stdio-Verbindung: Es ist für die Integration in IDEs und Tools gedacht, nicht für Agenten, die unabhängig von OMP laufen sollen. Alternativen im Headless-Modus findest du auf der [Seite zu `harness`](packages/harness.md).

### Offizielles MCP SDK

Das Paket `core` nutzt das offizielle `@modelcontextprotocol/sdk` (v1.32.2) mit den Transporten stdio, SSE und HTTP sowie Typsicherheit durch Zod.

### Automatische Erkennung der Einstellungen

Die meisten Pakete deklarieren `omp.settings` in ihrer `package.json`. Die Plugin-Einstellungen von OMPv1 (⌘,) zeigen sie automatisch an. Über `settings-registry.ts` aus core kannst du aus Code darauf zugreifen, etwa für Slash-Befehle oder paketübergreifende Konfiguration. Setzt du `*.enabled` auf `false`, fallen die zugehörigen Tools beim nächsten Start von OMP weg. Die Rangfolge ist: Umgebungsvariablen `OMP_PROVIDER_CAPABILITIES_<PAKET>_<EINSTELLUNG>`, die Datei `.omp/plugin-overrides.json` des Projekts, die Plugin-Einstellungen von OMP und `ompProviderCapabilities.<paket>` in `config.yml`. `batch.enabled` und `harness.enabled` direkt unter `ompProviderCapabilities` schalten alle Pakete der jeweiligen Art aus. `anonymous.<name>.enabled` taucht in dieser Oberfläche nicht auf; setze es daher in `config.yml` oder über eine Umgebungsvariable.

### Agenten-Loops für deinen eigenen Code

Die Provider-Pakete exportieren Klassen wie `DeepSeekAgentSDK`, die einen Loop mit Tool-Aufrufen über mehrere Turns ausführen. Tool-Aufrufe, Ergebnisse und Reasoning gehen im jeweils eigenen Format an den Provider zurück, und `result.history` kannst du an den nächsten Lauf übergeben, auch mit einem anderen Provider. Kiro, Junie und Devin haben keine öffentliche Chat-API; ihre Klassen melden deshalb, dass sie nicht verfügbar sind.

## Abdeckung nach Provider

| Provider | Provider-Paket | Batch | Server-Tools | Agent SDK | Harness-Paket |
|---|---|---|---|---|---|
| Anthropic | `anthropic` | ✓ | Advisor Tool, Tool Search, Programmatic Tools (Watchdog = nativ in OMP) | Harness | `claude-code` |
| OpenAI | `openai` | ✓ | Code Interpreter / File Search | Harness | `codex` |
| xAI | `xai` | ✓ | Agentisch (ohne Suche) | Harness | `grok-build` |
| OpenRouter | `openrouter` | ✓ | Schwerpunkt Batch | — | — |
| Qwen | `qwen` | ✓ | — | — | — |
| Together AI | `together` | ✓ | — | — | — |
| Mistral | `mistral` | ✓ | Agents API | — | — |
| Cloudflare | `cloudflare` | ✓ asynchron | — | — | — |
| Microsoft | — | — | — | Harness | `copilot` |
| Meta Muse | — | — | — | Harness | `muse-code-harness` |
| OpenCode | — | — | — | Harness | `opencode-harness` |
| DeepSeek DSH | — | — | — | ACP | `dsh` |
| Kimi Code | — | — | — | ACP | `kimi-code` |
| Kiro | — | — | — | ACP | `kiro-harness` |
| Kilo Code | — | — | — | ACP | `kilo-code` |
| Mistral Vibe | — | — | — | ACP (`vibe-acp`) | `mistral-vibe` |
| Google ADK | — | — | — | Harness | `google-adk` |
| Google Antigravity | — | — | — | **Nativ in OMP** | — |

## Tests

```bash
bun install
bun test
```

Die Tests laufen ohne echte API-Zugangsdaten (`bun test`).

| Testdatei | Abdeckung |
|---|---|
| `packages/core/tests/*.test.ts` | Zustandsautomat für Batches, Persistenz, Eignungsprüfung, Capabilities |
| `packages/harness/tests/harness.test.ts` | Driver-Vertrag, Typen, Sitzungsverwaltung |
| `packages/harness/tests/protocol/acp.test.ts` | Client für das ACP-Protokoll, JSON-RPC-Transport |
| `packages/claude-code/tests/*.test.ts` | Harness-Adapter für Claude Code |
| `packages/codex/tests/*.test.ts` | Codex-Harness (`@openai/codex-sdk`) |
| `packages/google-adk/tests/*.test.ts` | Google-ADK-Harness |
| `tests/agent-loops.test.ts` | Tool-Aufrufe und Ergebnisse, die die direkten HTTP-Agenten zurücksenden |
| `tests/anonymous-providers*.test.ts` | Opt-in-Provider, für die kein Konto nötig ist |
| `packages/muse-code-harness/tests/*.test.ts` | Harness-Adapter für Muse Code |
| `packages/grok-build/tests/*.test.ts` | ACP-Adapter für Grok Build |
| `packages/copilot/tests/*.test.ts` | Harness-Adapter für Copilot |

## Dokumentation

- [Capability-Matrix](../../research/provider-capabilities/CAPABILITY_MATRIX.md): vollständige Analyse der Provider-Funktionen (auf Englisch)
- [Modulare Architektur](../../research/provider-capabilities/MODULAR_ARCHITECTURE.md): Aufbau und Design der Pakete (auf Englisch)
- [Installationsanleitung](INSTALLATION.md): ausführliche Anweisungen zur Installation
- [Übersetzte Dokumentation (i18n)](../README.md): Spanisch (es, es-do), Portugiesisch (pt, pt-br), Chinesisch (zh), Japanisch (ja), Koreanisch (ko), Deutsch (de) und Türkisch (tr). Die Pakete können auch [ihre Meldungen in deiner Sprache anzeigen](INSTALLATION.md#sprache). Deine fehlt? [Wünsch sie dir](https://github.com/blyzer/omp-provider-capabilities/issues/new?template=language_request.yml)

## Mitwirken

Siehe [CONTRIBUTING.md](../../../CONTRIBUTING.md) (auf Englisch). Melde Sicherheitsprobleme bitte [vertraulich](../../../SECURITY.md) und nicht in einem Issue.

## Lizenz

[MIT](../../../LICENSE)
