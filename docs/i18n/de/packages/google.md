# @omp-provider-capabilities/google

Dieses Paket enthält einen Agenten-Loop für die Gemini-Modelle und ist zum Importieren in deinen eigenen Code gedacht. Es registriert keine OMP-Tools und fügt dem Chat keine Modelle hinzu: OMPv1 bringt diesen Provider bereits nativ mit. Es ist auch nicht im Marketplace, und `scripts/install.sh` installiert es nicht.

## Was das Paket exportiert

- **`GoogleAgentSDK`**: führt einen Agenten-Loop über mehrere Turns mit deinen eigenen Tools aus. Standardmodell ist `gemini-flash-latest`.
- `GOOGLE_PROVIDER_ID`: Kennung des Providers.

```typescript
import { GoogleAgentSDK } from "@omp-provider-capabilities/google";

const agent = new GoogleAgentSDK(apiKey);
const result = await agent.run("Hallo", { model: "gemini-flash-latest" });
console.log(result.error ?? result.output);
```

`result.history` enthält die Unterhaltung und lässt sich an den nächsten Lauf übergeben, auch mit einem anderen Provider.

## Installation

```sh
omp plugin install @omp-provider-capabilities/google
```

## Konfiguration

Die Klasse bekommt den API-Schlüssel im Konstruktor; Umgebungsvariablen liest sie nicht. Sie ruft mit diesem Schlüssel immer die HTTP-API von Gemini auf: `@google/adk` nutzt sie nicht, und optionale Abhängigkeiten braucht sie auch nicht.

## Verwandte Pakete

- Um Gemini aus OMP heraus mit Google ADK im Hintergrund zu befragen, nimm [google-adk](google-adk.md).
- Google Antigravity ist nativ in OMPv1.

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/google/README.md)
- [Index auf Deutsch](../INDEX.md)
