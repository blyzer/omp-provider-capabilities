# @omp-provider-capabilities/google-adk

Befrage aus OMPv1 heraus ein Gemini-Modell im Hintergrund, über das offizielle Agent Development Kit von Google (`@google/adk`). Das ist nicht Google Antigravity, das OMPv1 nativ unterstützt.

## Tools

| Tool | Funktion |
|---|---|
| `google_adk_spawn` | Startet eine Sitzung mit der Aufgabe aus `task` und optional der ID eines Gemini-Modells in `model` |
| `google_adk_status` | Fragt den Status ab; nach dem Ende der Sitzung ist die Antwort oder der Fehler dabei |
| `google_adk_cancel` | Bricht eine laufende Sitzung ab |

Du kannst mehrere Sitzungen gleichzeitig laufen lassen und jede einzeln abbrechen.

## Installation

```sh
omp plugin install @omp-provider-capabilities/google-adk
```

Dieser Befehl installiert auch `@google/adk`. Es läuft in einem eigenen Prozess, damit andere Extensions es nicht stören.

## Konfiguration

Setze eine dieser Variablen: `GOOGLE_GENAI_API_KEY`, `GOOGLE_API_KEY` oder `GEMINI_API_KEY`.

Steht `googleAdk.enabled` auf `false`, registriert das Paket keine Tools. Zum Ausschalten nutzt du `omp plugin config set @omp-provider-capabilities/google-adk googleAdk.enabled false` oder die Plugin-Einstellungen in OMP und startest OMP danach neu. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {google-adk: {enabled: false}}` in `~/.omp/agent/config.yml`.

## Einschränkungen

- **Nur Text**: Der Agent hat keine Tools. Er kann keine Dateien lesen, keinen Code ändern und keine Befehle ausführen.
- Das Modell sieht nur den Text aus `task`. Nimm deshalb den gesamten nötigen Kontext darin auf.

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/google-adk/README.md)
- [Index auf Deutsch](../INDEX.md)
