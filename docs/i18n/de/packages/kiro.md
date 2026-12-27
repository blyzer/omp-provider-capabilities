# @omp-provider-capabilities/kiro

Dieses Paket für Kiro ist zum Importieren in deinen eigenen Code gedacht. Es registriert keine OMP-Tools und fügt dem Chat keine Modelle hinzu: OMPv1 bringt diesen Provider bereits nativ mit. Es ist auch nicht im Marketplace, und `scripts/install.sh` installiert es nicht.

## Was das Paket exportiert

- **`KiroAgentSDK`**: implementiert die gemeinsame Schnittstelle `AgentSDK`. Kiro hat aber keine öffentliche Chat-API. Deshalb gibt `isAvailable()` `false` zurück, und `run()` antwortet mit einem Fehler, der das erklärt, ohne etwas zu senden.
- `KIRO_PROVIDER_ID`: Kennung des Providers.

## Installation

```sh
omp plugin install @omp-provider-capabilities/kiro
```

## Konfiguration

Das Paket braucht weder Schlüssel noch Umgebungsvariablen.

## Was du stattdessen nutzen kannst

- Für den Chat nimm den in OMPv1 integrierten Provider Kiro.
- Wenn du Kiro als externen Agenten nutzen willst, installiere [kiro-harness](kiro-harness.md).

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/kiro/README.md)
- [Index auf Deutsch](../INDEX.md)
