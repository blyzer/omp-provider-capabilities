# @omp-provider-capabilities/harness

Bibliothek mit der gemeinsamen Grundlage aller Harness-Adapter. Sie ist keine Extension: Sie registriert keine Tools. Installiere den Adapter für den Agenten, den du nutzen willst; diese Bibliothek kommt dann als Abhängigkeit mit.

## Was sie exportiert

- **`HarnessDriver`**: einheitliche Schnittstelle zum Steuern externer Coding-Agenten.
- **`HarnessCapabilities`**, **`HarnessSession`** und **`HarnessEvent`**: normalisierte Capabilities, Sitzungen und Events.
- **`SessionManager`**: verfolgt Sitzungen, Statuswechsel und den aufsummierten Verbrauch.
- **`AcpClient`**: Client für ACP (Agent Client Protocol) über JSON-RPC 2.0 und stdio.
- **`JsonRpcTransport`**: Transportschicht für JSON-RPC 2.0.

## Verfügbare Adapter

- **Mit SDK**: [claude-code](claude-code.md), [codex](codex.md), [google-adk](google-adk.md), [copilot](copilot.md), [muse-code-harness](muse-code-harness.md) und [opencode-harness](opencode-harness.md).
- **Mit ACP**: [grok-build](grok-build.md), [dsh](dsh.md), [kimi-code](kimi-code.md), [kiro-harness](kiro-harness.md), [kilo-code](kilo-code.md) und [mistral-vibe](mistral-vibe.md).

## ACP braucht eine aktive stdio-Verbindung

Der Agent läuft als Kindprozess von OMP. Endet OMP, endet auch der Agent. ACP-Adapter eignen sich deshalb für interaktive Sitzungen und für die Integration in IDEs oder andere Tools, aber nicht für Aufgaben im Hintergrund, die OMP überdauern sollen, und nicht für CI/CD.

Nutze in diesen Fällen direkt die CLI des Herstellers:

| Provider | Modus | Befehl |
|---|---|---|
| Grok Build | Headless | `grok -p "prompt" --output-format json` |
| Grok Build | Headless mit Streaming | `grok -p "prompt" --output-format streaming-json` |
| Grok Build | WebSocket-Server | `grok agent serve --bind 127.0.0.1:2419 --secret <token>` |
| Grok Build | WebSocket-Relay | `grok agent headless --grok-ws-url wss://relay` |
| DeepSeek | Headless | `dsh --profile headless "job" --json` |
| DeepSeek | Headless fortsetzen | `dsh --profile headless "job" --session-id <id>` |

## Installation

```sh
npm install @omp-provider-capabilities/harness
```

Diesen Befehl brauchst du nur, wenn du einen eigenen Adapter schreiben willst. Pakete, die die Bibliothek brauchen, installieren sie selbst mit.

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/harness/README.md)
- [Index auf Deutsch](../INDEX.md)
