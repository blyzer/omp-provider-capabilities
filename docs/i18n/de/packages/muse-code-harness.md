# @omp-provider-capabilities/muse-code-harness

Nutze Muse Code von Meta aus OMPv1 heraus als externen Coding-Agenten, über das offizielle `@muse-code/sdk` und das Protokoll MSP (Muse Session Protocol).

## Tools

| Tool | Funktion |
|---|---|
| `muse_code_spawn` | Startet eine Muse-Code-Sitzung mit der Aufgabe aus `task`; `workspacePath` und `model` sind optional |
| `muse_code_status` | Fragt den Status ab; nach dem Ende der Sitzung ist die Antwort oder der Fehler dabei |
| `muse_code_cancel` | Bricht eine laufende Sitzung ab |

Wenn du die Muse-Modelle in einem eigenen Agenten-Loop nutzen willst, sieh dir [meta](meta.md) an.

## Voraussetzungen

- `@muse-code/sdk` ab Version 1.4.15 (optionale Peer-Dependency).
- Installierte und angemeldete CLI von Muse Code (`muse`).

## Installation

```sh
omp plugin install @omp-provider-capabilities/muse-code-harness
cd ~/.omp/plugins
npm install @muse-code/sdk
```

Installiere das SDK in `~/.omp/plugins`: Aus einem anderen Verzeichnis findet das Plugin es nicht.

## Einstellungen

Steht `museCodeHarness.enabled` auf `false`, registriert das Paket keine Tools. Zum Ausschalten nutzt du `omp plugin config set @omp-provider-capabilities/muse-code-harness museCodeHarness.enabled false` oder die Plugin-Einstellungen in OMP und startest OMP danach neu. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {muse-code-harness: {enabled: false}}` in `~/.omp/agent/config.yml`.

## Einschränkungen

- `muse_code_status` liefert den Status, die Dauer und nach dem Ende der Sitzung die Antwort des Agenten in `output` oder den Fehler in `error`. Scheitert die Ausführung mittendrin, kann `output` unvollständig sein.
- **Die Tools lehnen Berechtigungsanfragen von Muse Code ab**, weil niemand sie beantworten kann, und `muse_code_status` listet sie in `declinedPermissions` auf. Um alle ohne Rückfrage zu genehmigen, nutze `omp plugin config set @omp-provider-capabilities/muse-code-harness museCodeHarness.permissions approve` und starte OMP neu. Das gilt für alle deine Projekte; mach es also nur, wenn das für dich überall in Ordnung ist. Anfragen, die eine Richtlinie einem Menschen vorbehält, werden weiterhin abgelehnt. Dateien eines Projekts und Umgebungsvariablen können diese Einstellung nicht ändern. Setzen die `.env`-Dateien eines Projekts eine Variable, die bestimmt, wo die Dateien von OMP liegen, etwa `HOME` oder `XDG_DATA_HOME`, werden Anfragen dort immer abgelehnt. Dasselbe gilt unter Linux nach `/fork` oder `/restart`, wenn du die Dateien von OMP außerhalb von `~/.omp` ablegst, und auf jedem System, wenn `PI_CODING_AGENT_DIR` einen relativen Pfad enthält oder `XDG_DATA_HOME` einen, der zu einem Ordner mit OMP-Dateien führt. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {muse-code-harness: {permissions: approve}}` in `~/.omp/agent/config.yml`.
- Aus Code wartet `createMuseCodeAdapter()` auf deine Antwort: Lies `status().pendingApprovals` und antworte mit `approve()`, oder übergib `permissions: "decline"` oder `"approve"`.
- Gib das Modell in `model` mit den IDs von Muse Code an. Ohne Angabe nimmt Muse Code sein Standardmodell.
- Der Agent hält nicht an, um Fragen zu stellen, weil niemand sie beantworten kann.

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/muse-code-harness/README.md)
- [Index auf Deutsch](../INDEX.md)
