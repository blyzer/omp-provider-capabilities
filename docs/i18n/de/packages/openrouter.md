# @omp-provider-capabilities/openrouter

Batch und Server-Tools von OpenRouter für OMPv1, mit Zugriff auf mehr als 640 Modelle.

## Tools

| Tool | Funktion |
|---|---|
| `openrouter_batch_submit` | Sendet einen Batch und gibt die Auftrags-ID zurück. Pro Batch ist nur ein Modell möglich |
| `openrouter_batch_job` | Je nach `action`: `list`, `status`, `results` oder `cancel` |
| `openrouter_server_side_call` | Aufruf der Responses API mit Server-Tools (Beta) |

Auf Batches gibt es in der Regel 50 % Rabatt.

Bei `openrouter_server_side_call` sind standardmäßig alle Tools ausgeschaltet:

- **Advisor** und **Subagent** schaltest du ein, indem du in `advisorModel` oder `subagentModel` ein Modell angibst.
- **Fusion**, **Web Fetch**, **Image Generation**, **Shell** und **Web Search** haben jeweils einen eigenen Parameter. Statt der letzten beiden nimmst du besser `bash` und `web_search` von OMPv1.

Das Paket exportiert außerdem `OpenRouterAgentSDK`, einen Loop mit Tool-Aufrufen; Standardmodell ist `anthropic/claude-sonnet-5.6`.

## Konfiguration

| Variable | Zweck |
|---|---|
| `OPENROUTER_API_KEY` | Für alle Tools erforderlich |

`batch.enabled` steuert die Batch-Tools, `tools.enabled` alle übrigen. Zum Ausschalten nutzt du zum Beispiel `omp plugin config set @omp-provider-capabilities/openrouter batch.enabled false` oder die Plugin-Einstellungen in OMP und startest OMP danach neu. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {openrouter: {batch.enabled: false}}` in `~/.omp/agent/config.yml`.

## Einschränkungen

- Vom Modell muss es eine Batch-Variante geben.
- OpenRouter schaltet das Abbrechen pro Organisation frei. Brichst du einen Batch ab, den nicht OpenAI ausgeführt hat, verlierst du die bereits fertigen Ergebnisse und zahlst trotzdem dafür.
- Fusion befragt mehrere Modelle und berechnet jedes davon.
- Aufträge werden samt Prompts und Ergebnissen in `.batch-store.json` im Arbeitsverzeichnis gespeichert. Nimm diese Datei nicht in die Versionskontrolle auf.

## Installation

```sh
omp plugin install @omp-provider-capabilities/openrouter
```

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/openrouter/README.md)
- [Index auf Deutsch](../INDEX.md)
