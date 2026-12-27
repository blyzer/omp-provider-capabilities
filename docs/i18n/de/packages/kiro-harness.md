# @omp-provider-capabilities/kiro-harness

Nutze Kiro aus OMPv1 heraus als externen Coding-Agenten. Der Adapter startet `kiro-cli acp` und spricht mit dem Agenten über den ACP-Client aus [harness](harness.md).

## Tools

| Tool | Funktion |
|---|---|
| `kiro_spawn` | Startet eine Kiro-Sitzung mit der Aufgabe aus `task`; `workspacePath` ist optional |
| `kiro_status` | Fragt den Status ab; nach dem Ende der Sitzung ist die Antwort oder der Fehler dabei |
| `kiro_cancel` | Bricht eine laufende Sitzung ab |

## Voraussetzungen

- Installierte und angemeldete CLI von Kiro; `kiro-cli acp` muss verfügbar sein.

## Installation

```sh
omp plugin install @omp-provider-capabilities/kiro-harness
```

## Konfiguration

| Variable | Zweck |
|---|---|
| `KIRO_PATH` | Pfad zum Programm, falls `kiro-cli` nicht im PATH liegt |

Steht `kiro-harness.enabled` auf `false`, registriert das Paket keine Tools. Zum Ausschalten nutzt du `omp plugin config set @omp-provider-capabilities/kiro-harness kiro-harness.enabled false` oder die Plugin-Einstellungen in OMP und startest OMP danach neu. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {kiro-harness: {enabled: false}}` in `~/.omp/agent/config.yml`.

## Einschränkungen

- Die Sitzung hängt an einer aktiven stdio-Verbindung: Endet OMP, endet auch der Agent.
- `kiro_status` liefert den Status, die Dauer und nach dem Ende der Sitzung die Antwort des Agenten in `output` oder den Fehler in `error`. Scheitert die Ausführung mittendrin, kann `output` unvollständig sein. Tokens werden nur angezeigt, wenn der Agent sie meldet; sonst ist der Wert 0.
- Die Tools lehnen Berechtigungsanfragen des Agenten automatisch ab, weil niemand sie beantworten kann, und `kiro_status` listet sie in `declinedPermissions` auf. Braucht der Agent diese Berechtigungen, erteile sie vorher in seiner eigenen CLI.
- Fortsetzen lässt sich eine Sitzung nur aus Code, mit der Methode `resume()` des Adapters.

## Andere Modi

Für CI/CD bietet Kiro einen Headless-Modus: `kiro-cli chat --no-interactive`.

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/kiro-harness/README.md)
- [Index auf Deutsch](../INDEX.md)
