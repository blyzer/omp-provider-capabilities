# @omp-provider-capabilities/xai

Batch und agentische Tools von xAI für OMPv1.

## Tools

| Tool | Funktion |
|---|---|
| `xai_batch_submit` | Sendet einen Batch und gibt die Auftrags-ID zurück |
| `xai_batch_job` | Je nach `action`: `list`, `status`, `results` oder `cancel` |
| `xai_agentic_call` | Aufruf der Responses API mit integrierten Tools von xAI |

Auf Batches gibt es 20 % Rabatt bei den Modellen, für die xAI dieses Angebot vorsieht.

`xai_agentic_call` aktiviert standardmäßig die Codeausführung. Alles andere ist optional: X Search, Collections Search (braucht `collectionIds`), Image Generation, Remote-MCP und Web Search. Für die Websuche nimmst du besser `web_search` von OMPv1.

Das Paket enthält außerdem `xAIAgentSDK`, einen Loop mit Tool-Aufrufen über die Responses API; Standardmodell ist `grok-4.6`.

## Konfiguration

| Variable | Zweck |
|---|---|
| `XAI_API_KEY` | Für alle Tools erforderlich |

`batch.enabled` steuert die Batch-Tools, `tools.enabled` alle übrigen. Zum Ausschalten nutzt du zum Beispiel `omp plugin config set @omp-provider-capabilities/xai batch.enabled false` oder die Plugin-Einstellungen in OMP und startest OMP danach neu. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {xai: {batch.enabled: false}}` in `~/.omp/agent/config.yml`.

## Einschränkungen

- **Tools von Remote-MCP-Servern laufen ohne Rückfrage.** Gib nur Server an, denen du vertraust, und schränke den Umfang mit `allowedTools` ein.
- Aufträge werden samt Prompts und Ergebnissen in `.batch-store.json` im Arbeitsverzeichnis gespeichert. Nimm diese Datei nicht in die Versionskontrolle auf.
- Wenn du Grok Build als externen Agenten nutzen willst, installiere [grok-build](grok-build.md).

## Installation

```sh
omp plugin install @omp-provider-capabilities/xai
```

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/xai/README.md)
- [Index auf Deutsch](../INDEX.md)
