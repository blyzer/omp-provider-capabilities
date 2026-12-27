# @omp-provider-capabilities/devin

Dieses Paket für Devin ist zum Importieren in deinen eigenen Code gedacht. Es registriert keine OMP-Tools und fügt dem Chat keine Modelle hinzu: OMPv1 bringt diesen Provider bereits nativ mit. Es ist auch nicht im Marketplace, und `scripts/install.sh` installiert es nicht.

## Was das Paket exportiert

- **`DevinAgentSDK`**: implementiert die gemeinsame Schnittstelle `AgentSDK`. Devin hat aber keine öffentliche Chat-API. Deshalb gibt `isAvailable()` `false` zurück, und `run()` antwortet mit einem Fehler, der das erklärt, ohne etwas zu senden.
- `DEVIN_PROVIDER_ID`: Kennung des Providers.

## Installation

```sh
omp plugin install @omp-provider-capabilities/devin
```

## Konfiguration

Das Paket braucht weder Schlüssel noch Umgebungsvariablen.

## Was du stattdessen nutzen kannst

Nimm den in OMPv1 integrierten Provider Devin, der Zugriff auf die SWE-Modelle gibt.

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/devin/README.md)
- [Index auf Deutsch](../INDEX.md)
