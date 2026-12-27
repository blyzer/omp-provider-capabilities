# Installationsanleitung

Du kannst diese Extension auf **4 Arten** installieren, je nachdem, was du brauchst.

## Schnellstart

Am schnellsten geht es aus einem lokalen Checkout:

```bash
cd /path/to/omp-provider-capabilities
bash scripts/install.sh user
```

Das legt in `~/.omp/agent/extensions/` Symlinks auf die **20 Extension-Pakete aus dem Marketplace** an (Batch-Provider + Harnesses der Hersteller). OMPv1 erkennt sie dort automatisch.

`core` und `harness` sind **Bibliotheken**. Das Skript überspringt die reinen Import-Pakete (`google`, `deepseek`, `kimi`, …), weil OMPv1 diese Provider bereits abdeckt, und `anonymous-providers`, das du über seinen Namen installierst. Für Antigravity gibt es hier kein Paket, weil OMPv1 es nativ unterstützt.

---

## Methode 1: OMP Marketplace

Das Repository enthält unter `.omp-plugin/marketplace.json` einen OMP-Marketplace-Katalog:

```bash
# Dieses Repository als Marketplace hinzufügen
omp plugin marketplace add blyzer/omp-provider-capabilities

# Verfügbare Plugins ansehen
omp plugin discover omp-provider-capabilities

# Provider oder Harness-Adapter installieren
omp plugin install anthropic@omp-provider-capabilities
omp plugin install claude-code@omp-provider-capabilities
```

### Verfügbare Plugins im Marketplace

Der Katalog enthält nur die Batch-Provider und die Harnesses der Hersteller, darunter `mistral-vibe`. Die reinen Import-Pakete und `anonymous-providers` gibt es auf npm, aber nicht hier.

| Plugin | Beschreibung |
|---|---|
| `anthropic@…` … `cloudflare@…` | Provider mit Batch oder besonderen gehosteten Tools |
| `claude-code@…` `codex@…` `copilot@…` `google-adk@…` `muse-code-harness@…` `opencode-harness@…` | Harness-Adapter mit offiziellem SDK |
| `grok-build@…` `dsh@…` `kimi-code@…` `kiro-harness@…` `kilo-code@…` `mistral-vibe@…` | Harness-Adapter mit ACP |

---

## Methode 2: npm + omppackages.com (empfohlen für die öffentliche Verteilung)

Jedes Paket wird auf npm veröffentlicht. Von dort erscheinen die Pakete innerhalb von etwa 30 Minuten automatisch auf [omppackages.com](https://omppackages.com), dem offiziellen Plugin-Katalog von OMP. Der Katalog sucht auf npm nach Paketen mit den Keywords `omp-package`, `omp-plugin`, `omp-extension` oder `oh-my-pi`.

### Auf npm veröffentlichen

```bash
# Probelauf: zeigt, was veröffentlicht würde
bash scripts/publish.sh

# Alle Pakete veröffentlichen
bash scripts/publish.sh publish

# Nur ein Paket veröffentlichen
bash scripts/publish.sh publish anthropic
```

Auch die CI veröffentlicht bei jedem Push auf `main` (`.github/workflows/publish.yml`), sofern `NPM_TOKEN` gesetzt ist. Bei Pull Requests läuft derselbe Workflow als Probelauf ohne das Token.

### Wie omppackages.com dein Paket findet

Die Seite durchsucht npm alle 30 Minuten nach Paketen mit OMP-Keywords. Die Extension-Pakete in diesem Repository enthalten die nötigen Keywords und erscheinen deshalb nach der Veröffentlichung automatisch.

Paketstatus auf omppackages.com:
- **Built for omp**: Das Paket hat ein OMP-Keyword
- **Works on omp**: Mindestens eine Person meldet, dass es funktioniert
- **Broken on omp**: Mehr Leute melden, dass es nicht funktioniert, als dass es funktioniert
- **Tested by omp packages**: Der automatische Test des Katalogs war erfolgreich

### Von npm oder omppackages.com installieren

```bash
# Mit dem Plugin-Manager von OMP installieren (lädt von npm)
omp plugin install @omp-provider-capabilities/anthropic
omp plugin install @omp-provider-capabilities/claude-code

# Oder mit npm im Plugin-Verzeichnis von OMP installieren
cd ~/.omp/plugins
npm install @omp-provider-capabilities/anthropic @omp-provider-capabilities/claude-code
```

Das Manifest `omp.extensions` in jedem **Extension**-Paket sagt OMPv1, welche TypeScript-Dateien es laden soll. Kompilieren ist nicht nötig: OMPv1 lädt `.ts`-Dateien direkt über Bun.

---

## Methode 3: Direkter Symlink (Entwicklung und lokale Nutzung)

```bash
# Alle Extension-Pakete im Benutzerverzeichnis installieren
bash scripts/install.sh user

# Alle im Projektverzeichnis installieren
bash scripts/install.sh project

# Nur ein Paket installieren
bash scripts/install.sh anthropic user
bash scripts/install.sh claude-code user
```

### Was das Skript macht

1. Legt `~/.omp/agent/extensions/@omp-provider-capabilities-anthropic` an → Symlink auf `packages/anthropic/`
2. Legt `~/.omp/agent/extensions/@omp-provider-capabilities-claude-code` an → Symlink auf `packages/claude-code/`
3. Und so weiter für jedes **Extension**-Paket (nicht für `core` / `harness`)

OMPv1 findet diese Verzeichnisse, liest das Feld `omp.extensions` in ihrer `package.json` und lädt die TypeScript-Dateien der Extension direkt.

### Installation prüfen

```bash
# OMP starten und geladene Extensions prüfen
omp /extensions

# Oder das Verzeichnis prüfen
ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-*
```

---

## Methode 4: Einmalig aus dem Quellcode laden

```bash
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
omp -e /path/to/omp-provider-capabilities/packages/claude-code/src/index.ts
```

---

## Wie OMPv1 Extensions lädt

OMPv1 findet Extensions auf **4 Wegen**:

| Priorität | Quelle | Beispiel |
|---|---|---|
| 1 | Automatisch erkannt (Benutzer) | `~/.omp/agent/extensions/` |
| 2 | Automatisch erkannt (Projekt) | `<cwd>/.omp/extensions/` |
| 3 | Installierte Plugins | `~/.omp/plugins/node_modules/` |
| 4 | Explizite CLI-Option | `omp -e /path/to/extension.ts` |

Für jedes gefundene Verzeichnis macht OMPv1 Folgendes:
1. Es liest `package.json` → Array `omp.extensions` (oder `pi.extensions` bei älteren Paketen)
2. Es lädt jeden Eintrag über Bun als TypeScript-Modul
3. Es ruft die exportierte Factory-Funktion mit der `ExtensionAPI` auf

**Kompilieren ist nicht nötig**: Bun führt TypeScript zur Laufzeit nativ aus.

---

## Systemvoraussetzungen

### Erforderlich
- **OMPv1**: installiert und funktionsfähig (`omp --version`)
- **Node.js 20+** oder **Bun**: zum Ausführen von TypeScript

### Optional (für Harness-Adapter)
- **CLIs / SDKs der Harnesses**: die eigentlichen Programme oder Peer-SDKs (Claude Code, Codex, `dsh`, `grok` usw.)

### Voraussetzungen je Harness

| Harness-Paket | Erforderlich |
|---|---|
| `claude-code` | `@anthropic-ai/claude-agent-sdk` / Claude Code |
| `codex` | `@openai/codex-sdk` |
| `google-adk` | `GOOGLE_GENAI_API_KEY` (`@google/adk` wird mitinstalliert) |
| `copilot` | `@microsoft/copilot-sdk` |
| `muse-code-harness` | `@muse-code/sdk` (+ CLI `muse`) |
| `opencode-harness` | `@opencode/sdk` |
| `grok-build` | CLI `grok` (ACP über stdio) |
| `dsh` | CLI `dsh` (ACP über stdio) |
| `kimi-code` | CLI `kimi` (ACP über stdio) |
| `kiro-harness` | `kiro-cli` (ACP über stdio) |
| `kilo-code` | CLI `kilo` (ACP über stdio) |
| `mistral-vibe` | `vibe-acp` (ACP von Mistral Vibe) |

Installiere das SDK eines Herstellers neben den Plugins: Führe zuerst `cd ~/.omp/plugins` aus und dann `npm install`. `claude-code` braucht außerdem `ANTHROPIC_API_KEY`; es reicht nicht, in der CLI angemeldet zu sein.

---

## Konfiguration

### Konfiguration auf Benutzerebene

```yaml
# ~/.omp/agent/config.yml
extensions:
  - ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic
  - ~/.omp/agent/extensions/@omp-provider-capabilities-claude-code
```

### Konfiguration auf Projektebene

```yaml
# .omp/config.yml
extensions:
  - ./extensions/@omp-provider-capabilities-anthropic
```

### CLI-Option

```bash
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

### Sprache

Die Pakete können ihre Tool-Namen, kurze Statusmeldungen und Hinweise in deiner Sprache anzeigen. Standard ist Englisch. Starte OMP nach einer Änderung neu:

```yaml
# ~/.omp/agent/config.yml
ompProviderCapabilities:
  ui:
    language: de
```

`language` kann `es`, `pt`, `pt-br`, `zh`, `ja`, `ko`, `de` oder `tr` sein. `auto` übernimmt die Sprache deines Terminals (`LC_ALL`, `LC_MESSAGES` oder `LANG`). Die Umgebungsvariable `OMP_PROVIDER_CAPABILITIES_UI_LANGUAGE` bewirkt dasselbe. Die Oberfläche von OMP selbst, die Beschreibungen der Einstellungen, die Anweisungen für das Modell, Batch-Ergebnisse und Fehlermeldungen eines Providers bleiben auf Englisch.

Deine Sprache fehlt? [Wünsch sie dir](https://github.com/blyzer/omp-provider-capabilities/issues/new?template=language_request.yml).

---

## Fehlerbehebung

### Extension wird nicht geladen

1. Prüfe, ob OMP die Extension findet:
   ```bash
   omp /extensions
   ```
2. Prüfe, ob der Symlink oder Pfad stimmt:
   ```bash
   ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic/
   ```
3. Prüfe das Manifest `omp.extensions`:
   ```bash
   cat ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic/package.json | grep -A2 extensions
   ```
4. Vergewissere dich, dass das Modul `export default function (pi) { … }` exportiert. Die Bibliotheken `core` und `harness` tun das absichtlich nicht.

### TypeScript-Fehler

OMPv1 lädt `.ts`-Dateien direkt über Bun. Wenn du TypeScript-Fehler siehst, stelle sicher, dass:
- deine OMP-Installation die Peer-Dependency `@oh-my-pi/pi-coding-agent` erfüllt
- die Extension-Datei eine Default-Funktion exportiert

### Harness nicht gefunden

Der Harness-Adapter sucht das CLI-Programm im PATH (ACP-Adapter) oder das optionale Peer-SDK. Prüfe, ob es vorhanden ist:
```bash
which claude  # Für Claude Code
which codex   # Für Codex
which dsh     # Für DSH
```

---

## Deinstallation

### Marketplace-Plugins
```bash
omp plugin uninstall anthropic@omp-provider-capabilities
omp plugin uninstall claude-code@omp-provider-capabilities
```

### npm-Pakete
```bash
cd ~/.omp/plugins
npm uninstall @omp-provider-capabilities/anthropic @omp-provider-capabilities/claude-code
```

### Per Symlink eingebundene Extensions
```bash
rm -rf ~/.omp/agent/extensions/@omp-provider-capabilities-*
```
