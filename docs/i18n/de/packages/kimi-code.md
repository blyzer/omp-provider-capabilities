# @omp-provider-capabilities/kimi-code

Nutze Kimi Code aus OMPv1 heraus als externen Coding-Agenten. Der Adapter startet `kimi acp` und spricht mit dem Agenten über den ACP-Client aus [harness](harness.md).

## Tools

| Tool | Funktion |
|---|---|
| `kimi_code_spawn` | Startet eine Kimi-Code-Sitzung mit der Aufgabe aus `task`; `workspacePath` ist optional |
| `kimi_code_status` | Fragt den Status ab; nach dem Ende der Sitzung ist die Antwort oder der Fehler dabei |
| `kimi_code_cancel` | Bricht eine laufende Sitzung ab |

## Voraussetzungen

- Installierte und angemeldete CLI von Kimi Code; `kimi acp` muss verfügbar sein.

## Installation

```sh
omp plugin install @omp-provider-capabilities/kimi-code
```

## Konfiguration

| Variable | Zweck |
|---|---|
| `KIMI_CODE_PATH` | Pfad zum Programm, falls `kimi` nicht im PATH liegt |

Steht `kimi-code.enabled` auf `false`, registriert das Paket keine Tools. Zum Ausschalten nutzt du `omp plugin config set @omp-provider-capabilities/kimi-code kimi-code.enabled false` oder die Plugin-Einstellungen in OMP und startest OMP danach neu. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {kimi-code: {enabled: false}}` in `~/.omp/agent/config.yml`.

## Einschränkungen

- Die Sitzung hängt an einer aktiven stdio-Verbindung: Endet OMP, endet auch der Agent.
- `kimi_code_status` liefert den Status, die Dauer und nach dem Ende der Sitzung die Antwort des Agenten in `output` oder den Fehler in `error`. Scheitert die Ausführung mittendrin, kann `output` unvollständig sein. Tokens werden nur angezeigt, wenn der Agent sie meldet; sonst ist der Wert 0.
- Die Tools lehnen Berechtigungsanfragen des Agenten automatisch ab, weil niemand sie beantworten kann, und `kimi_code_status` listet sie in `declinedPermissions` auf. Braucht der Agent diese Berechtigungen, erteile sie vorher in seiner eigenen CLI.
- Fortsetzen lässt sich eine Sitzung nur aus Code, mit der Methode `resume()` des Adapters.

## Andere Modi

Kimi Code bietet auch einen Webserver mit REST- und WebSocket-API (`kimi web`) und einen Headless-Modus (`kimi -p`). Wenn du die Kimi-Modelle in einem eigenen Agenten-Loop nutzen willst, sieh dir [kimi](kimi.md) an.

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/kimi-code/README.md)
- [Index auf Deutsch](../INDEX.md)
