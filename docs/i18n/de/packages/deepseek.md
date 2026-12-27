# @omp-provider-capabilities/deepseek

Dieses Paket enthält einen Agenten-Loop für die DeepSeek-Modelle und ist zum Importieren in deinen eigenen Code gedacht. Es registriert keine OMP-Tools und fügt dem Chat keine Modelle hinzu: OMPv1 bringt diesen Provider bereits nativ mit. Es ist auch nicht im Marketplace, und `scripts/install.sh` installiert es nicht.

## Was das Paket exportiert

- **`DeepSeekAgentSDK`**: führt einen Agenten-Loop über mehrere Turns mit deinen eigenen Tools aus. Standardmodell ist `deepseek-v4-pro`.
- `DEEPSEEK_PROVIDER_ID`: Kennung des Providers.

```typescript
import { DeepSeekAgentSDK } from "@omp-provider-capabilities/deepseek";

const agent = new DeepSeekAgentSDK(apiKey);
const result = await agent.run("Hallo", { model: "deepseek-v4-pro" });
console.log(result.error ?? result.output);
```

`result.history` enthält die Unterhaltung und lässt sich an den nächsten Lauf übergeben, auch mit einem anderen Provider.

## Installation

```sh
omp plugin install @omp-provider-capabilities/deepseek
```

## Konfiguration

Die Klasse bekommt den API-Schlüssel im Konstruktor; Umgebungsvariablen liest sie nicht.

## Verwandte Pakete

- Wenn du DeepSeek Harness als externen Agenten nutzen willst, installiere [dsh](dsh.md).

Setzt du eine Unterhaltung, die mit einem anderen Provider begonnen hat, mit Tools fort, schaltet die Klasse das Reasoning aus, weil DeepSeek frühere Turns ohne sein eigenes Reasoning ablehnt.

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/deepseek/README.md)
- [Index auf Deutsch](../INDEX.md)
