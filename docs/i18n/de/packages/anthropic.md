# @omp-provider-capabilities/anthropic

Batch und Server-Tools von Anthropic für OMPv1, direkt per HTTP. Das Paket ersetzt weder den Watchdog Advisor noch das Streaming der Katalogmodelle oder den Prompt-Cache im Chat; all das ist nativ in OMPv1.

## Tools

| Tool | Funktion |
|---|---|
| `anthropic_batch_submit` | Sendet einen Batch und gibt die Auftrags-ID zurück |
| `anthropic_batch_job` | Je nach `action`: `list`, `status`, `results` oder `cancel` |
| `anthropic_advisor_call` | Advisor Tool (`advisor_20260301`): Das ausführende Modell fragt während des Turns ein Advisor-Modell um Rat. Das ist nicht der Watchdog Advisor |
| `anthropic_tool_search_call` | Tool Search: Übergib deine Tools in `tools`; sie werden mit verzögertem Laden (deferred) mitgeschickt |
| `anthropic_programmatic_call` | Programmatic Tool Calling: Claude ruft deine Tools aus der Codeausführung heraus auf |

Die Aufrufe geben die unverarbeitete Antwort zurück. Die Extension führt deine Tools nicht aus: Das musst du selbst tun und das Ergebnis zurückschicken.

Das Paket enthält außerdem `AnthropicAgentSDK`, einen Agenten-Loop. Mit eigenen Tools oder einem Verlauf nutzt er die Messages API. In allen anderen Fällen nutzt er `@anthropic-ai/claude-agent-sdk`, sofern es installiert ist: Das ist die Umgebung von Claude Code und **bringt eigene lokale Tools mit**, etwa Read, Edit und Bash. Ist es nicht installiert, nutzt er ebenfalls die Messages API.

## Konfiguration

| Variable | Zweck |
|---|---|
| `ANTHROPIC_API_KEY` | Für alle Tools erforderlich |

Standardwerte: `claude-opus-5-6` als Advisor und als Modell des Agenten (`claude-fable-5-2` als Advisor, wenn das ausführende Modell Fable oder Mythos 5.1 oder neuer ist) und `maxTokens` 16000. Der optionale Parameter `effort` entspricht `output_config.effort`.

`batch.enabled` steuert die Batch-Tools, `tools.enabled` alle übrigen. Zum Ausschalten nutzt du zum Beispiel `omp plugin config set @omp-provider-capabilities/anthropic batch.enabled false` oder die Plugin-Einstellungen in OMP und startest OMP danach neu. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {anthropic: {batch.enabled: false}}` in `~/.omp/agent/config.yml`.

## Einschränkungen

- Opus 5.6 und Fable setzen eine Datenaufbewahrung von 30 Tagen voraus. Arbeitet deine Organisation mit Zero Data Retention, gib `advisorModel: "claude-opus-5-5"` an.
- Aufträge werden samt Prompts und Ergebnissen in `.batch-store.json` im Arbeitsverzeichnis gespeichert. Nimm diese Datei nicht in die Versionskontrolle auf.
- Für Claude-Code-Sitzungen nimm [claude-code](claude-code.md).

## Installation

```sh
omp plugin install @omp-provider-capabilities/anthropic
```

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/anthropic/README.md)
- [Index auf Deutsch](../INDEX.md)
