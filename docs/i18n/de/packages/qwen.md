# @omp-provider-capabilities/qwen

Batch für Qwen (Alibaba/Dashscope) in OMPv1, über die OpenAI-kompatible API.

## Tools

| Tool | Funktion |
|---|---|
| `qwen_batch_submit` | Sendet einen Batch und gibt die Auftrags-ID zurück. Pro Batch ist nur ein Modell möglich |
| `qwen_batch_job` | Je nach `action`: `list`, `status`, `results` oder `cancel` |

Auf Batches gibt es 50 % Rabatt, und sie unterstützen einen Kontext von 256K Tokens.

Das Paket exportiert außerdem `QwenAgentSDK`, einen Loop mit Tool-Aufrufen; Standardmodell ist `qwen3.7-plus`.

## Konfiguration

| Variable | Zweck |
|---|---|
| `DASHSCOPE_API_KEY` | Erforderlich |
| `DASHSCOPE_BATCH_BASE_URL` | Optional: ändert den Batch-Endpunkt |

Die Schlüssel gelten jeweils nur für eine Region. Standardmäßig wird der Endpunkt in Peking genutzt; ist dein Schlüssel aus Singapur, setze:

```sh
export DASHSCOPE_BATCH_BASE_URL=https://dashscope-intl.aliyuncs.com/compatible-mode
```

`batch.enabled` steuert die Batch-Tools. Zum Ausschalten nutzt du `omp plugin config set @omp-provider-capabilities/qwen batch.enabled false` oder die Plugin-Einstellungen in OMP und startest OMP danach neu. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {qwen: {batch.enabled: false}}` in `~/.omp/agent/config.yml`.

## Einschränkungen

- Aufträge werden samt Prompts und Ergebnissen in `.batch-store.json` im Arbeitsverzeichnis gespeichert. Nimm diese Datei nicht in die Versionskontrolle auf.

## Installation

```sh
omp plugin install @omp-provider-capabilities/qwen
```

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/qwen/README.md)
- [Index auf Deutsch](../INDEX.md)
