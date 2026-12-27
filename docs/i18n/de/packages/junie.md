# @omp-provider-capabilities/junie

Metadaten und Hilfsfunktionen für JetBrains Junie: Provider, die eigene Schlüssel unterstützen (BYOK), und Konfiguration zum Selbsthosten der Mellum-Modelle. Das Paket fügt dem Chat keine Modelle hinzu, weil OMPv1 Junie bereits nativ mitbringt. Es ist auch nicht im Marketplace, und `scripts/install.sh` installiert es nicht.

## Tool

| Tool | Funktion |
|---|---|
| `junie_capabilities` | Gibt die Funktionen von Junie (BYOK, Mellum, MCP und ACP) als JSON zurück |

## Was das Paket exportiert

- `getJunieCapabilities()`: dieselben Daten wie das Tool. Enthalten sind die BYOK-Provider: Anthropic, OpenAI, Google, xAI, OpenRouter, GitHub Copilot, LiteLLM, Ollama und LM Studio.
- `MELLUM_MODELS`, `isMellumModel()` und `getMellumHostingConfig()`: Mellum-Modelle und Befehle, um sie mit Ollama oder vLLM zu hosten, samt Hugging-Face-Repository und benötigtem VRAM.
- `JUNIE_ENV_VARS` und `getJunieAuthUrl()`: Namen der Umgebungsvariablen von Junie und Adressen für die Anmeldung.
- `JunieAgentSDK`: Junie hat keine öffentliche Chat-API. Deshalb gibt `isAvailable()` `false` zurück, und `run()` antwortet mit einem Fehler, der das erklärt.

## Installation

```sh
omp plugin install @omp-provider-capabilities/junie
```

## Konfiguration

Das Paket braucht keine Schlüssel. Die Variablen aus `JUNIE_ENV_VARS`, etwa `JUNIE_API_KEY` oder `JUNIE_MODEL`, verwendet Junie und nicht diese Extension.

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/junie/README.md)
- [Index auf Deutsch](../INDEX.md)
