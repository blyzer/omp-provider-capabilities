# @omp-provider-capabilities/openai

Batch und gehostete Tools von OpenAI für OMPv1.

## Tools

| Tool | Funktion |
|---|---|
| `openai_batch_submit` | Sendet einen Batch und gibt die Auftrags-ID zurück. Pro Batch ist nur ein Modell möglich |
| `openai_batch_job` | Je nach `action`: `list`, `status`, `results` oder `cancel` |
| `openai_server_side_call` | Aufruf der Responses API mit von OpenAI gehosteten Tools |

Auf Batches gibt es 50 % Rabatt.

`openai_server_side_call` aktiviert standardmäßig Code Interpreter. Alles andere ist optional: File Search (braucht `vectorStoreIds`), Image Generation, Remote-MCP, Shell und Web Search. Statt der letzten beiden nimmst du besser `bash` und `web_search` von OMPv1.

Das Paket enthält außerdem `OpenAIAgentSDK`, einen Loop mit Tool-Aufrufen über die Responses API; Standardmodell ist `gpt-6.1-sol`. Er ruft immer die HTTP-API von OpenAI mit dem Schlüssel auf, den du dem Konstruktor übergibst: `@openai/agents` nutzt er nicht, und optionale Abhängigkeiten braucht er auch nicht.

## Konfiguration

| Variable | Zweck |
|---|---|
| `OPENAI_API_KEY` | Für alle Tools erforderlich |

`batch.enabled` steuert die Batch-Tools, `tools.enabled` alle übrigen. Zum Ausschalten nutzt du zum Beispiel `omp plugin config set @omp-provider-capabilities/openai batch.enabled false` oder die Plugin-Einstellungen in OMP und startest OMP danach neu. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {openai: {batch.enabled: false}}` in `~/.omp/agent/config.yml`.

## Einschränkungen

- **Tools von Remote-MCP-Servern laufen ohne Rückfrage.** Gib nur Server an, denen du vertraust, und schränke den Umfang mit `allowedTools` ein.
- Aufträge werden samt Prompts und Ergebnissen in `.batch-store.json` im Arbeitsverzeichnis gespeichert. Nimm diese Datei nicht in die Versionskontrolle auf.

## Installation

```sh
omp plugin install @omp-provider-capabilities/openai
```

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/openai/README.md)
- [Index auf Deutsch](../INDEX.md)
