# @omp-provider-capabilities/dsh

Nutze DeepSeek Harness (DSH) aus OMPv1 heraus als externen Coding-Agenten. Der Adapter startet `dsh acp` und spricht mit dem Agenten über den ACP-Client aus [harness](harness.md).

## Tools

| Tool | Funktion |
|---|---|
| `dsh_spawn` | Startet eine DeepSeek-Harness-Sitzung mit der Aufgabe aus `task`; `workspacePath` ist optional |
| `dsh_status` | Fragt den Status ab; nach dem Ende der Sitzung ist die Antwort oder der Fehler dabei |
| `dsh_cancel` | Bricht eine laufende Sitzung ab |

## Voraussetzungen

- Installierte und angemeldete CLI von DeepSeek Harness (DSH); `dsh acp` muss verfügbar sein.

## Installation

```sh
omp plugin install @omp-provider-capabilities/dsh
```

## Konfiguration

| Variable | Zweck |
|---|---|
| `DSH_PATH` | Pfad zum Programm, falls `dsh` nicht im PATH liegt |

Steht `dsh.enabled` auf `false`, registriert das Paket keine Tools. Zum Ausschalten nutzt du `omp plugin config set @omp-provider-capabilities/dsh dsh.enabled false` oder die Plugin-Einstellungen in OMP und startest OMP danach neu. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {dsh: {enabled: false}}` in `~/.omp/agent/config.yml`.

## Einschränkungen

- Die Sitzung hängt an einer aktiven stdio-Verbindung: Endet OMP, endet auch der Agent.
- `dsh_status` liefert den Status, die Dauer und nach dem Ende der Sitzung die Antwort des Agenten in `output` oder den Fehler in `error`. Scheitert die Ausführung mittendrin, kann `output` unvollständig sein. Tokens werden nur angezeigt, wenn der Agent sie meldet; sonst ist der Wert 0.
- Die Tools lehnen Berechtigungsanfragen des Agenten automatisch ab, weil niemand sie beantworten kann, und `dsh_status` listet sie in `declinedPermissions` auf. Braucht der Agent diese Berechtigungen, erteile sie vorher in seiner eigenen CLI.
- Fortsetzen lässt sich eine Sitzung nur aus Code, mit der Methode `resume()` des Adapters.

## Andere Modi

Für CI/CD oder Aufgaben im Hintergrund nimm `dsh --profile headless`. Die Befehle stehen unter [harness](harness.md). Wenn du die DeepSeek-Modelle in einem eigenen Agenten-Loop nutzen willst, sieh dir [deepseek](deepseek.md) an.

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/dsh/README.md)
- [Index auf Deutsch](../INDEX.md)
