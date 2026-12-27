# @omp-provider-capabilities/codex

Nutze OpenAI Codex aus OMPv1 heraus als externen Coding-Agenten, über das offizielle `@openai/codex-sdk`. Das Paket fügt keinen weiteren Chat-Provider hinzu: Für Inferenz bleibt `openai-codex-*` nativ in OMP.

## Tools

| Tool | Funktion |
|---|---|
| `codex_spawn` | Startet eine Codex-Sitzung mit der Aufgabe aus `task`; `workspacePath` und `model` sind optional |
| `codex_status` | Fragt den Status ab; nach dem Ende der Sitzung ist die Antwort oder der Fehler dabei |
| `codex_cancel` | Bricht eine laufende Sitzung ab |

Der Adapter streamt die Events mit `thread.runStreamed()` und liest den Verbrauch aus den `turn.completed`-Events.

## Voraussetzungen

- `@openai/codex-sdk` (optionale Peer-Dependency).
- Eine Anmeldung über Codex CLI oder ChatGPT, oder alternativ `OPENAI_API_KEY`. Ist dieser nicht gesetzt, wird `CODEX_API_KEY` verwendet.

## Installation

```sh
omp plugin install @omp-provider-capabilities/codex
cd ~/.omp/plugins
npm install @openai/codex-sdk
```

Installiere das SDK in `~/.omp/plugins`: Aus einem anderen Verzeichnis findet das Plugin es nicht.

## Einstellungen

Steht `codex.enabled` auf `false`, registriert das Paket keine Tools. Zum Ausschalten nutzt du `omp plugin config set @omp-provider-capabilities/codex codex.enabled false` oder die Plugin-Einstellungen in OMP und startest OMP danach neu. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {codex: {enabled: false}}` in `~/.omp/agent/config.yml`.

## Einschränkungen

- `codex_status` liefert den Status, die Dauer und nach dem Ende der Sitzung die Antwort des Agenten in `output` oder den Fehler in `error`. Scheitert die Ausführung mittendrin, kann `output` unvollständig sein.
- Berechtigungsanfragen des Agenten kannst du über die OMP-Tools nicht beantworten. Konfiguriere die Berechtigungen in Codex.
- Codex startet, ohne zu prüfen, ob das Verzeichnis ein Git-Repository ist. Sieh dir den angegebenen `workspacePath` also genau an.

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/codex/README.md)
- [Index auf Deutsch](../INDEX.md)
