# @omp-provider-capabilities/meta

Dieses Paket enthält einen Agenten-Loop für die Muse-Modelle von Meta (Spark, Wonder und Ember) und ist zum Importieren in deinen eigenen Code gedacht. Es registriert keine OMP-Tools und fügt dem Chat keine Modelle hinzu: OMPv1 bringt diesen Provider bereits nativ mit. Es ist auch nicht im Marketplace, und `scripts/install.sh` installiert es nicht.

## Was das Paket exportiert

- **`MetaAgentSDK`**: führt einen Agenten-Loop über mehrere Turns mit deinen eigenen Tools aus. Standardmodell ist `muse-spark-1.3`.
- `META_PROVIDER_ID`: Kennung des Providers.

```typescript
import { MetaAgentSDK } from "@omp-provider-capabilities/meta";

const agent = new MetaAgentSDK(apiKey);
const result = await agent.run("Hallo", { model: "muse-spark-1.3" });
console.log(result.error ?? result.output);
```

`result.history` enthält die Unterhaltung und lässt sich an den nächsten Lauf übergeben, auch mit einem anderen Provider.

## Installation

```sh
omp plugin install @omp-provider-capabilities/meta
```

## Konfiguration

Die Klasse bekommt den API-Schlüssel im Konstruktor; Umgebungsvariablen liest sie nicht.

## Verwandte Pakete

- Wenn du Muse Code als externen Agenten nutzen willst, installiere [muse-code-harness](muse-code-harness.md).

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/meta/README.md)
- [Index auf Deutsch](../INDEX.md)
