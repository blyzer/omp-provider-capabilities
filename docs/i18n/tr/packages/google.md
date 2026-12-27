# @omp-provider-capabilities/google

Gemini modelleri için, kendi kodunuzdan içe aktarmanız amacıyla hazırlanmış ajan döngüsü. OMP aracı kaydetmez ve sohbete model eklemez: OMPv1 bu sağlayıcıyı zaten yerleşik olarak içerir. Marketplace'te yer almaz ve `scripts/install.sh` tarafından da kurulmaz.

## Neleri dışa aktarır?

- **`GoogleAgentSDK`**: kendi araçlarınızla çok turlu bir ajan döngüsü çalıştırır. Varsayılan model `gemini-flash-latest` modelidir.
- `GOOGLE_PROVIDER_ID`: sağlayıcının kimliği.

```typescript
import { GoogleAgentSDK } from "@omp-provider-capabilities/google";

const agent = new GoogleAgentSDK(apiKey);
const result = await agent.run("Merhaba", { model: "gemini-flash-latest" });
console.log(result.error ?? result.output);
```

`result.history` konuşmayı içerir ve bir sonraki çalıştırmaya, başka bir sağlayıcıyla bile, aktarılabilir.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/google
```

## Yapılandırma

Sınıf, API anahtarını kurucusunda (constructor) alır; ortam değişkenlerini okumaz. Her zaman bu anahtarla Gemini'nin HTTP API'sini çağırır: `@google/adk` kullanmaz ve isteğe bağlı bağımlılıklara ihtiyaç duymaz.

## İlgili paketler

- OMP'den Google ADK ile arka planda Gemini'ye danışmak için [google-adk](google-adk.md) paketini kullanın.
- Google Antigravity, OMPv1'de yerleşiktir.

## Gemini API CLI

Google'ın [Gemini API CLI](https://github.com/google-gemini/gemini-api-cli) aracı (`gemini-api`), bir ajana müzik ve video oluşturma, dosya ve YouTube videosu analizi, ses kayıtlarını yazıya dökme ve Deep Research için kabuk komutları sağlar. Bunun için ne bu pakete ne de bir bağdaştırıcıya ihtiyacınız var: OMPv1 onu Google'ın becerisi (skill) üzerinden kullanabilir. [CLI'yi kurun](https://github.com/google-gemini/gemini-api-cli#installation), `GEMINI_API_KEY` değişkenine [Google AI Studio](https://aistudio.google.com/api-keys) üzerinden aldığınız anahtarı atayın (CLI `GOOGLE_API_KEY` değişkenini okumaz), beceriyi bu komutla ekleyin ve OMP'yi yeniden başlatın:

```sh
npx skills add google-gemini/gemini-skills --skill gemini-api-cli -g
```

CLI beta aşamasındadır ve varsayılan modellerinin çoğu ücretli bir anahtar gerektirir.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/google/README.md)
- [Türkçe dizin](../INDEX.md)
