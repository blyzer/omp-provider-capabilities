# @omp-provider-capabilities/kimi

Dieses Paket enthält einen Agenten-Loop für die Kimi-Modelle und ist zum Importieren in deinen eigenen Code gedacht. Es registriert keine OMP-Tools und fügt dem Chat keine Modelle hinzu: OMPv1 bringt diesen Provider bereits nativ mit. Es ist auch nicht im Marketplace, und `scripts/install.sh` installiert es nicht.

## Was das Paket exportiert

- **`KimiAgentSDK`**: führt einen Agenten-Loop über mehrere Turns mit deinen eigenen Tools aus. Standardmodell ist `kimi-k3.1-pro`.
- `KIMI_PROVIDER_ID`: Kennung des Providers.

```typescript
import { KimiAgentSDK } from "@omp-provider-capabilities/kimi";

const agent = new KimiAgentSDK(apiKey);
const result = await agent.run("Hallo", { model: "kimi-k3.1-pro" });
console.log(result.error ?? result.output);
```

`result.history` enthält die Unterhaltung und lässt sich an den nächsten Lauf übergeben, auch mit einem anderen Provider.

## Installation

```sh
omp plugin install @omp-provider-capabilities/kimi
```

## Konfiguration

Die Klasse bekommt den API-Schlüssel im Konstruktor; Umgebungsvariablen liest sie nicht.

## Verwandte Pakete

- Wenn du Kimi Code als externen Agenten nutzen willst, installiere [kimi-code](kimi-code.md).

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/kimi/README.md)
- [Index auf Deutsch](../INDEX.md)
