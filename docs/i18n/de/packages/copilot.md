# @omp-provider-capabilities/copilot

Nutze GitHub Copilot aus OMPv1 heraus als externen Coding-Agenten, über das offizielle `@microsoft/copilot-sdk`.

## Tools

| Tool | Funktion |
|---|---|
| `copilot_spawn` | Startet eine GitHub-Copilot-Sitzung mit der Aufgabe aus `task`; `workspacePath` und `model` sind optional |
| `copilot_status` | Fragt den Status ab; nach dem Ende der Sitzung ist die Antwort oder der Fehler dabei |
| `copilot_cancel` | Bricht eine laufende Sitzung ab |

Du kannst den Adapter auch aus deinem eigenen Code nutzen:

```typescript
import { createCopilotAdapter } from "@omp-provider-capabilities/copilot";

const adapter = createCopilotAdapter({ permissions: "decline" });
const session = await adapter.start({
  task: "Implement a binary search tree",
  workspacePath: "/path/to/project",
});

for await (const event of adapter.events(session)) {
  console.log(event.type, event);
}

await adapter.dispose();
```

## Voraussetzungen

- `@microsoft/copilot-sdk` (optionale Peer-Dependency). Fehlt es, schlägt die Sitzung mit einem Fehler fehl, der erklärt, wie du es installierst.

## Installation

```sh
omp plugin install @omp-provider-capabilities/copilot
cd ~/.omp/plugins
npm install @microsoft/copilot-sdk
```

Installiere das SDK in `~/.omp/plugins`: Aus einem anderen Verzeichnis findet das Plugin es nicht.

## Einstellungen

Steht `copilot.enabled` auf `false`, registriert das Paket keine Tools. Zum Ausschalten nutzt du `omp plugin config set @omp-provider-capabilities/copilot copilot.enabled false` oder die Plugin-Einstellungen in OMP und startest OMP danach neu. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {copilot: {enabled: false}}` in `~/.omp/agent/config.yml`.

## Einschränkungen

- `copilot_status` liefert den Status, die Dauer und nach dem Ende der Sitzung die Antwort des Agenten in `output` oder den Fehler in `error`. Scheitert die Ausführung mittendrin, kann `output` unvollständig sein.
- `usage` summiert die Tokens und Anfragen aller Modellaufrufe, auch die von Subagenten. `inputTokens` enthält die Tokens aus dem Cache. Kosten sind nicht dabei, weil Copilot sie nicht in Dollar angibt.
- **Die Tools lehnen Berechtigungsanfragen von Copilot ab**, weil niemand sie beantworten kann, und `copilot_status` listet sie in `declinedPermissions` auf. Um alle ohne Rückfrage zu genehmigen, nutze `omp plugin config set @omp-provider-capabilities/copilot copilot.permissions approve` und starte OMP neu. Das gilt für alle deine Projekte; mach es also nur, wenn das für dich überall in Ordnung ist. Anfragen, die eine Richtlinie einem Menschen vorbehält, werden weiterhin abgelehnt. Dateien eines Projekts und Umgebungsvariablen können diese Einstellung nicht ändern. Setzen die `.env`-Dateien eines Projekts eine Variable, die bestimmt, wo die Dateien von OMP liegen, etwa `HOME` oder `XDG_DATA_HOME`, werden Anfragen dort immer abgelehnt. Dasselbe gilt unter Linux nach `/fork` oder `/restart`, wenn du die Dateien von OMP außerhalb von `~/.omp` ablegst, und auf jedem System, wenn `PI_CODING_AGENT_DIR` einen relativen Pfad enthält oder `XDG_DATA_HOME` einen, der zu einem Ordner mit OMP-Dateien führt. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {copilot: {permissions: approve}}` in `~/.omp/agent/config.yml`.
- Aus Code wartet `createCopilotAdapter()` auf deine Antwort: Lies `status().pendingApprovals` und antworte mit `approve()`, oder übergib `permissions: "decline"` oder `"approve"`.
- Mehrere Sitzungen gleichzeitig sind möglich, persistente Sitzungen und das Fortsetzen von Sitzungen dagegen nicht.
- Gib das Modell in `model` mit den IDs von Copilot an. Ohne Angabe nimmt Copilot sein Standardmodell.

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/copilot/README.md)
- [Index auf Deutsch](../INDEX.md)
