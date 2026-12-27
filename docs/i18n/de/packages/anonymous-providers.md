# @omp-provider-capabilities/anonymous-providers

Ergänzt OMPv1 über `registerProvider` um Modell-Provider, für die du kein Konto brauchst. Es gibt keinen Proxy, und es werden keine Zugangsdaten gespeichert. **Alle Provider sind aus, bis du sie einschaltest.**

## Installation

```sh
omp plugin install @omp-provider-capabilities/anonymous-providers
```

Das Paket ist nicht im Marketplace, und `scripts/install.sh` installiert es nicht: Du musst es über seinen Namen installieren.

## Einen Provider einschalten

Setze `anonymous.<name>.enabled` in `~/.omp/agent/config.yml` auf den booleschen Wert `true`:

```yaml
# ~/.omp/agent/config.yml
ompProviderCapabilities:
  anonymous:
    kilo:
      enabled: true
```

Alternativ geht das mit einer Umgebungsvariable:

```sh
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_KILO_ENABLED=true     # Kostenlose Kilo-Modelle
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_AIHORDE_ENABLED=true  # AI Horde
```

Bei jedem anderen Wert, auch beim String `"yes"`, bleibt der Provider aus. Die Änderung gilt ab dem nächsten Start von OMP. Den Datenschutzhinweis der eingeschalteten Provider siehst du zu Beginn der ersten Sitzung nach dem Start von OMP.

In OMP 19.0.1 findet `omp --model kilo-anon/<id>` keine IDs, die einen Doppelpunkt enthalten, etwa solche, die auf `:free` enden. Nimm mit dieser Option `kilo-anon/kilo-auto/free`, oder wähle das Modell in einer Sitzung mit `/model`.

## Provider

| Provider | Name in OMP | Modelle | Datenschutz | Limits |
|---|---|---|---|---|
| Kilo Gateway, kostenlose Modelle | `kilo-anon` | Nur solche, die in der Modellliste mit `isFree: true` gekennzeichnet sind und Text ausgeben | Kilo protokolliert Anfragen und kann Modelle damit trainieren | Limit pro IP-Adresse, ohne veröffentlichten Wert; das kostenlose Angebot ändert sich innerhalb von Stunden |
| AI Horde | `aihorde-anon` | Textmodelle mit mindestens 16.000 Tokens Kontext | Prompts gehen an Rechner von Freiwilligen; Prompts und IP-Adresse werden erfasst | Niedrigste Priorität in der Warteschlange; die verfügbaren Rechner wechseln |
| LLM7 | `llm7-anon` | Keine | Nicht geprüft | **Gesperrt**: Zu den Bedingungen des anonymen Zugangs wurde kein offizieller Text gefunden |

## Bevor du sie einschaltest

- **Sende keinen vertraulichen Code und keine vertraulichen Daten.**
- **Kilo**: Die [Nutzungsbedingungen](https://kilo.ai/terms) erlauben Kilo, das, was du sendest, einschließlich Quellcode, zur Verbesserung seiner Dienste zu verwenden. Die dort angebotenen kostenlosen Modelle von NVIDIA sind nur zum Testen gedacht und dürfen keine personenbezogenen oder vertraulichen Daten bekommen.
- **AI Horde**: Lies die [Nutzungsbedingungen](https://aihorde.net/terms) und die [Datenschutzerklärung](https://aihorde.net/privacy). Verboten sind Nutzungen im Zusammenhang mit Kryptowährungen und solche, die Polizeibehörden zugutekommen; außerdem musst du älter als 13 Jahre sein.

## Garantien

- **Aus kostenlos wird nie kostenpflichtig**: Registriert werden nur Modelle, die die Modellliste selbst als kostenlos kennzeichnet.
- **Der Katalog wird nicht stillschweigend geleert**: Fällt der Server aus oder antwortet er mit etwas Ungültigem, wird ein Fehler gemeldet, und OMPv1 behält die Liste 24 Stunden lang im Cache.
- **Deine Konfiguration wird nicht überschrieben**: Provider, deren Name oder Verbindung bereits in deiner `models.yml` steht, werden übersprungen.
- **Nur HTTPS**, ausgenommen Loopback-Adressen für Tests.

## Weitere Informationen

- [README des Pakets (auf Englisch)](../../../../packages/anonymous-providers/README.md)
- [Index auf Deutsch](../INDEX.md)
