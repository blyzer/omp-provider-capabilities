# @omp-provider-capabilities/kilo

Dieses Paket enthält einen Agenten-Loop für das Kilo-Gateway, das mehr als 500 Modelle von über 60 Providern bündelt, und ist zum Importieren in deinen eigenen Code gedacht. Es registriert keine OMP-Tools und fügt dem Chat keine Modelle hinzu: OMPv1 bringt diesen Provider bereits nativ mit. Es ist auch nicht im Marketplace, und `scripts/install.sh` installiert es nicht.

## Was das Paket exportiert

- **`KiloAgentSDK`**: führt einen Agenten-Loop über mehrere Turns mit deinen eigenen Tools aus. Standardmodell ist `kilo-auto/efficient`.
- `KILO_PROVIDER_ID`: Kennung des Providers.

```typescript
import { KiloAgentSDK } from "@omp-provider-capabilities/kilo";

const agent = new KiloAgentSDK(apiKey);
const result = await agent.run("Hallo", { model: "kilo-auto/efficient" });
console.log(result.error ?? result.output);
```

`result.history` enthält die Unterhaltung und lässt sich an den nächsten Lauf übergeben, auch mit einem anderen Provider.

## Installation

```sh
omp plugin install @omp-provider-capabilities/kilo
```

## Konfiguration

Die Klasse bekommt den API-Schlüssel im Konstruktor; Umgebungsvariablen liest sie nicht.

## Verwandte Pakete

- Wenn du Kilo Code als externen Agenten nutzen willst, installiere [kilo-code](kilo-code.md).
- Wie du die kostenlosen Kilo-Modelle ohne Konto nutzt, steht unter [anonymous-providers](anonymous-providers.md).

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/kilo/README.md)
- [Index auf Deutsch](../INDEX.md)
