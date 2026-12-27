# @omp-provider-capabilities/opencode-harness

Nutze OpenCode aus OMPv1 heraus als externen Coding-Agenten, über das offizielle `@opencode/sdk`.

## Tools

| Tool | Funktion |
|---|---|
| `opencode_spawn` | Startet eine OpenCode-Sitzung mit der Aufgabe aus `task`; `workspacePath` und `model` sind optional |
| `opencode_status` | Fragt den Status ab; nach dem Ende der Sitzung ist die Antwort oder der Fehler dabei |
| `opencode_cancel` | Bricht eine laufende Sitzung ab |

Unabhängig von diesem Adapter bietet OpenCode auch einen Servermodus (`opencode serve`) und eine Weboberfläche (`opencode web`).

## Voraussetzungen

- `@opencode/sdk` ab Version 2.4.0 (optionale Peer-Dependency).
- Installierte und angemeldete CLI von OpenCode.

## Installation

```sh
omp plugin install @omp-provider-capabilities/opencode-harness
cd ~/.omp/plugins
npm install @opencode/sdk
```

Installiere das SDK in `~/.omp/plugins`: Aus einem anderen Verzeichnis findet das Plugin es nicht.

## Einstellungen

Steht `opencodeHarness.enabled` auf `false`, registriert das Paket keine Tools. Zum Ausschalten nutzt du `omp plugin config set @omp-provider-capabilities/opencode-harness opencodeHarness.enabled false` oder die Plugin-Einstellungen in OMP und startest OMP danach neu. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {opencode-harness: {enabled: false}}` in `~/.omp/agent/config.yml`.

## Einschränkungen

- `opencode_status` liefert den Status, die Dauer und nach dem Ende der Sitzung die Antwort des Agenten in `output` oder den Fehler in `error`. Scheitert die Ausführung mittendrin, kann `output` unvollständig sein.
- `usage` summiert die Tokens aller Modellaufrufe, auch die von Subagenten, und in `requests` die Schritte der Agenten. Dazu kommen die von OpenCode geschätzten Kosten in Dollar. `inputTokens` enthält die Tokens aus dem Cache nicht, `outputTokens` schließt das Reasoning ein.
- Wenn der Agent wegen der Konfiguration von OpenCode um eine Berechtigung bittet, **lehnen die Tools ab**, weil niemand antworten kann, und `opencode_status` listet die Anfrage in `declinedPermissions` auf. Der Agent macht ohne diese Berechtigung weiter. Um etwas zu erlauben, setze es in der Konfiguration von OpenCode auf `allow`. Fragen an den Benutzer werden ebenfalls verworfen.
- Aus Code wartet `createOpenCodeAdapter()` auf deine Antwort: Lies `status().pendingApprovals` und antworte mit `approve()`, oder übergib `permissions: "decline"` oder `"approve"`. Eine Genehmigung gilt nur für diese eine Anfrage; lehnst du eine ab, werden auch die übrigen desselben Schritts abgelehnt.
- Die Sitzung läuft, bis auch ihre Subagenten und die Befehle im Hintergrund fertig sind. Laufen nur noch Befehle, wartet sie bis zu 10 Minuten, weil ein Server nie endet; danach beendet OpenCode sie. Aus Code änderst du das mit `shellWaitMs`.
- Gib das Modell in `model` als `provider/model` mit den IDs von OpenCode an. Ohne Angabe gilt das Modell aus der Konfiguration von OpenCode.

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/opencode-harness/README.md)
- [Index auf Deutsch](../INDEX.md)
