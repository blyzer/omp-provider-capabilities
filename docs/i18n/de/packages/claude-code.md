# @omp-provider-capabilities/claude-code

Nutze Claude Code aus OMPv1 heraus als externen Coding-Agenten, über das offizielle `@anthropic-ai/claude-agent-sdk`.

## Tools

| Tool | Funktion |
|---|---|
| `claude_code_spawn` | Startet eine Claude-Code-Sitzung mit der Aufgabe aus `task`; `workspacePath` und `model` sind optional |
| `claude_code_status` | Fragt den Status ab; nach dem Ende der Sitzung ist die Antwort oder der Fehler dabei |
| `claude_code_cancel` | Bricht eine laufende Sitzung ab |

Für deinen eigenen Code exportiert das Paket `ClaudeCodeAdapter` und `createClaudeCodeAdapter`.

## Voraussetzungen

- `@anthropic-ai/claude-agent-sdk` ab Version 0.3.0 (optionale Peer-Dependency).
- Installierte CLI von Claude Code.
- Gesetzter `ANTHROPIC_API_KEY`. Er ist auch dann erforderlich, wenn du in der CLI angemeldet bist: Ohne ihn gibt `claude_code_spawn` einen Fehler zurück.

## Installation

```sh
omp plugin install @omp-provider-capabilities/claude-code
cd ~/.omp/plugins
npm install @anthropic-ai/claude-agent-sdk
```

Installiere das SDK in `~/.omp/plugins`: Aus einem anderen Verzeichnis findet das Plugin es nicht.

## Einstellungen

Steht `claudeCode.enabled` auf `false`, registriert das Paket keine Tools. `claudeCode.model` ist das Modell, das genutzt wird, wenn `claude_code_spawn` kein `model` bekommt. Zum Ausschalten nutzt du `omp plugin config set @omp-provider-capabilities/claude-code claudeCode.enabled false` oder die Plugin-Einstellungen in OMP und startest OMP danach neu. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {claude-code: {enabled: false}}` in `~/.omp/agent/config.yml`.

## Einschränkungen

- `claude_code_status` liefert den Status, die Dauer und nach dem Ende der Sitzung die Antwort des Agenten in `output` oder den Fehler in `error`. Scheitert die Ausführung mittendrin, kann `output` unvollständig sein.
- Die Sitzungen laufen im Berechtigungsmodus `acceptEdits`: **Claude Code bearbeitet Dateien im Workspace ohne Rückfrage**. Ausgenommen sind geschützte Dateien, etwa in `.git/hooks`. Alles andere, was eine Berechtigung braucht, wird abgelehnt, auch die meisten Shell-Befehle wie `npm test`, denn niemand kann antworten. `claude_code_status` listet das Abgelehnte in `declinedPermissions` auf. Der Agent macht ohne diesen Schritt weiter, daher kann eine Sitzung mit `completed` enden, obwohl etwas fehlt. Um einen Befehl in allen deinen Projekten zu erlauben, trage eine Regel in `~/.claude/settings.json` ein, zum Beispiel `{"permissions": {"allow": ["Bash(npm test:*)"]}}`. Für einen Befehl mit einer Ersetzung wie `npm test -- $(date)` gilt diese Regel nicht: Dafür brauchst du eine Regel mit dem genauen Befehl, `Bash(npm test -- $(date))`. Jede Sitzung ist auf 50 Turns begrenzt.

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/claude-code/README.md)
- [Index auf Deutsch](../INDEX.md)
