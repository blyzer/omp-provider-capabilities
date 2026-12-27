# @omp-provider-capabilities/harness

Tüm harness bağdaştırıcılarının ortak temelini oluşturan kütüphane. Bir eklenti değildir: araç kaydetmez. Kullanmak istediğiniz ajanın bağdaştırıcısını kurun; bu kütüphane bağımlılık olarak onunla birlikte gelir.

## Neleri dışa aktarır?

- **`HarnessDriver`**: harici kodlama ajanlarını kontrol etmek için tek arayüz.
- **`HarnessCapabilities`**, **`HarnessSession`** ve **`HarnessEvent`**: normalleştirilmiş yetenekler, oturumlar ve olaylar.
- **`SessionManager`**: oturum takibi, durum geçişleri ve birikmiş kullanım.
- **`AcpClient`**: JSON-RPC 2.0 ve stdio üzerinden çalışan ACP (Agent Client Protocol) istemcisi.
- **`JsonRpcTransport`**: JSON-RPC 2.0 taşıma katmanı.

## Kullanılabilir bağdaştırıcılar

- **SDK ile**: [claude-code](claude-code.md), [codex](codex.md), [google-adk](google-adk.md), [copilot](copilot.md), [muse-code-harness](muse-code-harness.md) ve [opencode-harness](opencode-harness.md).
- **ACP ile**: [grok-build](grok-build.md), [dsh](dsh.md), [kimi-code](kimi-code.md), [kiro-harness](kiro-harness.md), [kilo-code](kilo-code.md) ve [mistral-vibe](mistral-vibe.md).

## ACP etkin bir stdio bağlantısı gerektirir

Ajan, OMP'nin alt süreci olarak çalışır. OMP sonlanırsa ajan da sonlanır. Bu nedenle ACP bağdaştırıcıları etkileşimli oturumlar ve IDE'lerle veya başka araçlarla entegrasyon için uygundur; OMP kapandıktan sonra da sürmesi gereken arka plan görevleri ve CI/CD için uygun değildir.

Bu durumlarda doğrudan üreticinin CLI'ını kullanın:

| Sağlayıcı | Mod | Komut |
|---|---|---|
| Grok Build | Headless | `grok -p "prompt" --output-format json` |
| Grok Build | Akışlı headless | `grok -p "prompt" --output-format streaming-json` |
| Grok Build | WebSocket sunucusu | `grok agent serve --bind 127.0.0.1:2419 --secret <token>` |
| Grok Build | WebSocket relay | `grok agent headless --grok-ws-url wss://relay` |
| DeepSeek | Headless | `dsh --profile headless "job" --json` |
| DeepSeek | Headless modda sürdürme | `dsh --profile headless "job" --session-id <id>` |

## Kurulum

```sh
npm install @omp-provider-capabilities/harness
```

Bu komuta yalnızca kendi bağdaştırıcınızı yazacaksanız ihtiyacınız olur. Kütüphaneye ihtiyaç duyan paketler onu zaten kurar.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/harness/README.md)
- [Türkçe dizin](../INDEX.md)
