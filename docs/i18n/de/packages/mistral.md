# @omp-provider-capabilities/mistral

Batch und integrierte Tools von Mistral für OMPv1.

## Tools

| Tool | Funktion |
|---|---|
| `mistral_batch_submit` | Sendet einen Batch und gibt die Auftrags-ID zurück. Pro Batch ist nur ein Modell möglich |
| `mistral_batch_job` | Je nach `action`: `list`, `status`, `results` oder `cancel` |
| `mistral_agent_call` | Aufruf der Conversations API mit integrierten Tools |

Auf Batches gibt es 50 % Rabatt.

`mistral_agent_call` aktiviert standardmäßig Code Interpreter. Alles andere ist optional: Image Generation, Document Library (`libraryIds`), Connectors (`connectorIds`) und Web Search. Für die Websuche nimmst du besser `web_search` von OMPv1. Die Aufrufe werden bei Mistral nicht gespeichert. Connectors ersetzen die frühere Option `mcp`.

Das Paket enthält außerdem `MistralAgentSDK`, einen Loop mit Tool-Aufrufen über Chat Completions; Standardmodell ist `mistral-large-latest`.

## Konfiguration

| Variable | Zweck |
|---|---|
| `MISTRAL_API_KEY` | Für alle Tools erforderlich |

`batch.enabled` steuert die Batch-Tools, `tools.enabled` alle übrigen. Zum Ausschalten nutzt du zum Beispiel `omp plugin config set @omp-provider-capabilities/mistral batch.enabled false` oder die Plugin-Einstellungen in OMP und startest OMP danach neu. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {mistral: {batch.enabled: false}}` in `~/.omp/agent/config.yml`.

## Einschränkungen

- Aufträge werden samt Prompts und Ergebnissen in `.batch-store.json` im Arbeitsverzeichnis gespeichert. Nimm diese Datei nicht in die Versionskontrolle auf.
- Wenn du den Coding-Agenten Vibe nutzen willst, installiere [mistral-vibe](mistral-vibe.md).

## Installation

```sh
omp plugin install @omp-provider-capabilities/mistral
```

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/mistral/README.md)
- [Index auf Deutsch](../INDEX.md)
