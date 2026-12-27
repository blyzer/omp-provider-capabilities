# @omp-provider-capabilities/grok-build

Nutze Grok Build aus OMPv1 heraus als externen Coding-Agenten. Der Adapter startet `grok agent stdio` und spricht mit dem Agenten über den ACP-Client aus [harness](harness.md).

## Tools

| Tool | Funktion |
|---|---|
| `grok_build_spawn` | Startet eine Grok-Build-Sitzung mit der Aufgabe aus `task`; `workspacePath` ist optional |
| `grok_build_status` | Fragt den Status ab; nach dem Ende der Sitzung ist die Antwort oder der Fehler dabei |
| `grok_build_cancel` | Bricht eine laufende Sitzung ab |

## Voraussetzungen

- Installierte und angemeldete CLI von Grok Build; `grok agent stdio` muss verfügbar sein.

## Installation

```sh
omp plugin install @omp-provider-capabilities/grok-build
```

## Konfiguration

| Variable | Zweck |
|---|---|
| `GROK_BUILD_PATH` | Pfad zum Programm, falls `grok` nicht im PATH liegt |

Steht `grok-build.enabled` auf `false`, registriert das Paket keine Tools. Zum Ausschalten nutzt du `omp plugin config set @omp-provider-capabilities/grok-build grok-build.enabled false` oder die Plugin-Einstellungen in OMP und startest OMP danach neu. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {grok-build: {enabled: false}}` in `~/.omp/agent/config.yml`.

## Einschränkungen

- Die Sitzung hängt an einer aktiven stdio-Verbindung: Endet OMP, endet auch der Agent.
- `grok_build_status` liefert den Status, die Dauer und nach dem Ende der Sitzung die Antwort des Agenten in `output` oder den Fehler in `error`. Scheitert die Ausführung mittendrin, kann `output` unvollständig sein. Tokens werden nur angezeigt, wenn der Agent sie meldet; sonst ist der Wert 0.
- Die Tools lehnen Berechtigungsanfragen des Agenten automatisch ab, weil niemand sie beantworten kann, und `grok_build_status` listet sie in `declinedPermissions` auf. Braucht der Agent diese Berechtigungen, erteile sie vorher in seiner eigenen CLI.
- Fortsetzen lässt sich eine Sitzung nur aus Code, mit der Methode `resume()` des Adapters.

## Andere Modi

Für Agenten, die unabhängig von OMP laufen sollen, bietet Grok Build einen WebSocket-Server (`grok agent serve`), ein WebSocket-Relay und einen Headless-Modus (`grok -p`). Die Befehle stehen unter [harness](harness.md).

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/grok-build/README.md)
- [Index auf Deutsch](../INDEX.md)
