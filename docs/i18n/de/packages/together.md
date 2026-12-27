# @omp-provider-capabilities/together

Batch für Together AI in OMPv1, mit Zugriff auf eine große Auswahl an Open-Source-Modellen.

## Tools

| Tool | Funktion |
|---|---|
| `together_batch_submit` | Sendet einen Batch und gibt die Auftrags-ID zurück. Pro Batch ist nur ein Modell möglich |
| `together_batch_job` | Je nach `action`: `list`, `status`, `results` oder `cancel` |

Das Paket exportiert außerdem `TogetherAgentSDK`, einen Loop mit Tool-Aufrufen; Standardmodell ist `zai-org/GLM-5.3-Flash`.

## Konfiguration

| Variable | Zweck |
|---|---|
| `TOGETHER_API_KEY` | Erforderlich |

`batch.enabled` steuert die Batch-Tools. Zum Ausschalten nutzt du `omp plugin config set @omp-provider-capabilities/together batch.enabled false` oder die Plugin-Einstellungen in OMP und startest OMP danach neu. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {together: {batch.enabled: false}}` in `~/.omp/agent/config.yml`.

## Einschränkungen

- Für Chatmodelle gibt es keinen Batch-Rabatt. Der Vorteil ist, dass für Batches eigene Rate-Limits gelten.
- Aufträge werden samt Prompts und Ergebnissen in `.batch-store.json` im Arbeitsverzeichnis gespeichert. Nimm diese Datei nicht in die Versionskontrolle auf.

## Installation

```sh
omp plugin install @omp-provider-capabilities/together
```

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/together/README.md)
- [Index auf Deutsch](../INDEX.md)
