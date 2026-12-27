# @omp-provider-capabilities/kilo-code

Nutze Kilo Code aus OMPv1 heraus als externen Coding-Agenten. Der Adapter startet `kilo acp` und spricht mit dem Agenten über den ACP-Client aus [harness](harness.md).

## Tools

| Tool | Funktion |
|---|---|
| `kilo_code_spawn` | Startet eine Kilo-Code-Sitzung mit der Aufgabe aus `task`; `workspacePath` ist optional |
| `kilo_code_status` | Fragt den Status ab; nach dem Ende der Sitzung ist die Antwort oder der Fehler dabei |
| `kilo_code_cancel` | Bricht eine laufende Sitzung ab |

## Voraussetzungen

- Installierte und angemeldete CLI von Kilo Code; `kilo acp` muss verfügbar sein.

## Installation

```sh
omp plugin install @omp-provider-capabilities/kilo-code
```

## Konfiguration

| Variable | Zweck |
|---|---|
| `KILO_CODE_PATH` | Pfad zum Programm, falls `kilo` nicht im PATH liegt |

Steht `kilo-code.enabled` auf `false`, registriert das Paket keine Tools. Zum Ausschalten nutzt du `omp plugin config set @omp-provider-capabilities/kilo-code kilo-code.enabled false` oder die Plugin-Einstellungen in OMP und startest OMP danach neu. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {kilo-code: {enabled: false}}` in `~/.omp/agent/config.yml`.

## Einschränkungen

- Die Sitzung hängt an einer aktiven stdio-Verbindung: Endet OMP, endet auch der Agent.
- `kilo_code_status` liefert den Status, die Dauer und nach dem Ende der Sitzung die Antwort des Agenten in `output` oder den Fehler in `error`. Scheitert die Ausführung mittendrin, kann `output` unvollständig sein. Tokens werden nur angezeigt, wenn der Agent sie meldet; sonst ist der Wert 0.
- Die Tools lehnen Berechtigungsanfragen des Agenten automatisch ab, weil niemand sie beantworten kann, und `kilo_code_status` listet sie in `declinedPermissions` auf. Braucht der Agent diese Berechtigungen, erteile sie vorher in seiner eigenen CLI.
- Fortsetzen lässt sich eine Sitzung nur aus Code, mit der Methode `resume()` des Adapters.

## Andere Modi

Kilo Code bietet auch einen Servermodus (`kilo serve`), die Verbindung zu einem laufenden Server (`kilo attach`) und ein Remote-Relay (`kilo remote`). Wenn du das Kilo-Gateway in einem eigenen Agenten-Loop nutzen willst, sieh dir [kilo](kilo.md) an.

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/kilo-code/README.md)
- [Index auf Deutsch](../INDEX.md)
