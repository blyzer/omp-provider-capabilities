# @omp-provider-capabilities/mistral-vibe

Nutze Mistral Vibe aus OMPv1 heraus als externen Coding-Agenten. Der Adapter startet `vibe-acp`, das ACP-Programm des Herstellers, und spricht mit ihm über den Client aus [harness](harness.md). Batch und die Tools der Mistral-API findest du in [mistral](mistral.md).

## Tools

| Tool | Funktion |
|---|---|
| `mistral_vibe_spawn` | Startet eine Mistral-Vibe-Sitzung mit der Aufgabe aus `task`; `workspacePath` ist optional |
| `mistral_vibe_status` | Fragt den Status ab; nach dem Ende der Sitzung ist die Antwort oder der Fehler dabei |
| `mistral_vibe_cancel` | Bricht eine laufende Sitzung ab |

## Voraussetzungen

Installiere die Vibe-CLI; sie enthält `vibe` und `vibe-acp`:

```sh
curl -LsSf https://mistral.ai/vibe/install.sh | bash
# oder: uv tool install --python 3.14 mistral-vibe

command -v vibe-acp
```

Starte danach einmal `vibe`, um dich anzumelden, im Browser oder mit einem API-Schlüssel. Vibe speichert seine Konfiguration in `~/.vibe/`.

## Installation

```sh
omp plugin install @omp-provider-capabilities/mistral-vibe
```

## Konfiguration

| Variable | Zweck |
|---|---|
| `MISTRAL_VIBE_ACP_PATH` | Pfad zum Programm, falls `vibe-acp` nicht im PATH liegt |
| `VIBE_ACP_PATH` | Alternative; gilt, wenn die obere Variable nicht gesetzt ist |

Steht `mistral-vibe.enabled` auf `false`, registriert das Paket keine Tools. Zum Ausschalten nutzt du `omp plugin config set @omp-provider-capabilities/mistral-vibe mistral-vibe.enabled false` oder die Plugin-Einstellungen in OMP und startest OMP danach neu. Hast du mit `scripts/install.sh` installiert, setze stattdessen `ompProviderCapabilities: {mistral-vibe: {enabled: false}}` in `~/.omp/agent/config.yml`.

## Einschränkungen

- Die Sitzung hängt an einer aktiven stdio-Verbindung: Endet OMP, endet auch der Agent.
- `mistral_vibe_status` liefert den Status, die Dauer und nach dem Ende der Sitzung die Antwort des Agenten in `output` oder den Fehler in `error`. Scheitert die Ausführung mittendrin, kann `output` unvollständig sein. Tokens werden nur angezeigt, wenn der Agent sie meldet; sonst ist der Wert 0.
- Die Tools lehnen Berechtigungsanfragen des Agenten automatisch ab, weil niemand sie beantworten kann, und `mistral_vibe_status` listet sie in `declinedPermissions` auf. Braucht der Agent diese Berechtigungen, erteile sie vorher in seiner eigenen CLI.
- Fortsetzen lässt sich eine Sitzung nur aus Code, mit der Methode `resume()` des Adapters.

## Dokumentation des Herstellers

- [Vibe in anderen IDEs nutzen](https://docs.mistral.ai/vibe/code/use-vibe-in-other-ides)
- [ACP einrichten](https://github.com/mistralai/mistral-vibe/blob/main/docs/acp-setup.md)

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/mistral-vibe/README.md)
- [Index auf Deutsch](../INDEX.md)
