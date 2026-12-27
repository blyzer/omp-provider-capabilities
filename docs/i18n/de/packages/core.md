# @omp-provider-capabilities/core

Bibliothek mit der Infrastruktur, die sich die anderen Pakete teilen. Sie ist keine Extension: Sie registriert keine Tools und wird normalerweise automatisch als Abhängigkeit eines Providers oder Harness installiert.

## Was sie bietet

- **Batch**: Zustandsautomat, JSON-Persistenz, Eignungsprüfung, ein Client für OpenAI-kompatible APIs und `registerBatchTools`, das die Tools `*_batch_submit` und `*_batch_job` anlegt.
- **Zugangsdaten**: `CredentialResolver` prüft nur, ob die Umgebungsvariablen vorhanden sind, die die jeweilige Batch-API verlangt. Um die Authentifizierung kümmert sich OMP.
- **Capability-Registry**: `CapabilityRegistry` und `BetaFeatureRegistry` beschreiben, was jeder Provider unterstützt.
- **Agenten-Loops**: die Schnittstelle `AgentSDK`, `AgentSDKRegistry` und die Funktionen `runAgentLoop`, `runChatCompletionsAgent` und `runResponsesAgent`.
- **MCP**: re-exportiert das offizielle `@modelcontextprotocol/sdk` mit Hilfsfunktionen wie `createMCPServer`.
- **Einstellungen**: `getSettings`, `writeSettings` und `getAllSettings`.
- **Provider-Registrierung per Tabelle**: `createTableRegistrar`, genutzt von `anonymous-providers`.

## Einstellungen

`getSettings` liest den Abschnitt `ompProviderCapabilities` aus `~/.omp/agent/config.yml`. Die Umgebungsvariablen `OMP_PROVIDER_CAPABILITIES_*` haben Vorrang vor der Datei. Ist `PI_CODING_AGENT_DIR` gesetzt, wird die Datei in diesem Verzeichnis gesucht.

## Installation

```sh
npm install @omp-provider-capabilities/core
```

Diesen Befehl brauchst du nur, wenn du die Bibliothek in deinen eigenen Code importieren willst. Pakete, die sie brauchen, installieren sie selbst mit.

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/core/README.md)
- [Index auf Deutsch](../INDEX.md)
