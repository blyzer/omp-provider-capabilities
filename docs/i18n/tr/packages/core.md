# @omp-provider-capabilities/core

Diğer paketlerin paylaştığı altyapıyı içeren kütüphane. Bir eklenti değildir: araç kaydetmez ve normalde bir sağlayıcının veya harness'in bağımlılığı olarak kendiliğinden kurulur.

## Neler sunar?

- **Toplu işler**: durum makinesi, JSON olarak kalıcı depolama, uygunluk değerlendirmesi, OpenAI uyumlu API'ler için bir istemci ve `*_batch_submit` ile `*_batch_job` araçlarını oluşturan `registerBatchTools`.
- **Kimlik bilgileri**: `CredentialResolver` yalnızca her toplu iş API'sinin gerektirdiği ortam değişkenlerinin bulunup bulunmadığını denetler. Kimlik doğrulamayı OMP üstlenir.
- **Yetenek kaydı**: `CapabilityRegistry` ve `BetaFeatureRegistry`, her sağlayıcının neleri desteklediğini tanımlar.
- **Ajan döngüleri**: `AgentSDK` arayüzü, `AgentSDKRegistry` ve `runAgentLoop`, `runChatCompletionsAgent` ve `runResponsesAgent` fonksiyonları.
- **MCP**: resmî `@modelcontextprotocol/sdk` paketini, `createMCPServer` gibi yardımcı fonksiyonlarla birlikte yeniden dışa aktarır.
- **Ayarlar**: `getSettings`, `writeSettings` ve `getAllSettings`.
- **Tabloyla sağlayıcı kaydı**: `anonymous-providers` paketinin kullandığı `createTableRegistrar`.

## Ayarlar

`getSettings`, `~/.omp/agent/config.yml` dosyasının `ompProviderCapabilities` bölümünü okur. `OMP_PROVIDER_CAPABILITIES_*` ortam değişkenleri dosyaya göre önceliklidir. `PI_CODING_AGENT_DIR` tanımlarsanız dosya o dizinde aranır.

## Kurulum

```sh
npm install @omp-provider-capabilities/core
```

Bu komuta yalnızca kütüphaneyi kendi kodunuzdan içe aktaracaksanız ihtiyacınız olur. Kütüphaneye ihtiyaç duyan paketler onu zaten kurar.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/core/README.md)
- [Türkçe dizin](../INDEX.md)
