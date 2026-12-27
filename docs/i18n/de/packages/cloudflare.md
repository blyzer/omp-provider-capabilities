# @omp-provider-capabilities/cloudflare

Asynchrone Batches über Queues mit Cloudflare Workers AI für OMPv1.

## Tools

| Tool | Funktion |
|---|---|
| `cloudflare_batch_submit` | Sendet einen Batch und gibt die Auftrags-ID zurück. Pro Batch ist nur ein Modell möglich |
| `cloudflare_batch_job` | Je nach `action`: `list`, `status` oder `results` |

Das Paket exportiert außerdem `CloudflareAgentSDK`, einen Loop mit Tool-Aufrufen; Standardmodell ist `@cf/meta/llama-3.3-70b-instruct-fp8-fast`.

## Konfiguration

| Variable | Zweck |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Erforderlich |
| `CLOUDFLARE_ACCOUNT_ID` | Erforderlich |

`batch.enabled` steuert die Batch-Tools. Zum Ausschalten nutzt du `omp plugin config set @omp-provider-capabilities/cloudflare batch.enabled false` oder die Plugin-Einstellungen in OMP und startest OMP danach neu. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {cloudflare: {batch.enabled: false}}` in `~/.omp/agent/config.yml`.

## Einschränkungen

- Bei Cloudflare lässt sich ein Batch nicht mehr abbrechen, sobald er in der Queue ist.
- Die Eingabe folgt dem Batch-Schema des jeweiligen Modells: `gpt-oss` akzeptiert kein `maxTokens`, und Llama 3.3 bekommt die Nachrichten zu einem einzigen Prompt zusammengefügt.
- Aufträge werden samt Prompts und Ergebnissen in `.batch-store.json` im Arbeitsverzeichnis gespeichert. Nimm diese Datei nicht in die Versionskontrolle auf.

## Installation

```sh
omp plugin install @omp-provider-capabilities/cloudflare
```

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/cloudflare/README.md)
- [Index auf Deutsch](../INDEX.md)
