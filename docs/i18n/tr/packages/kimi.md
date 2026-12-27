# @omp-provider-capabilities/kimi

Kimi modelleri için, kendi kodunuzdan içe aktarmanız amacıyla hazırlanmış ajan döngüsü. OMP aracı kaydetmez ve sohbete model eklemez: OMPv1 bu sağlayıcıyı zaten yerleşik olarak içerir. Marketplace'te yer almaz ve `scripts/install.sh` tarafından da kurulmaz.

## Neleri dışa aktarır?

- **`KimiAgentSDK`**: kendi araçlarınızla çok turlu bir ajan döngüsü çalıştırır. Varsayılan model `kimi-k3.1-pro` modelidir.
- `KIMI_PROVIDER_ID`: sağlayıcının kimliği.

```typescript
import { KimiAgentSDK } from "@omp-provider-capabilities/kimi";

const agent = new KimiAgentSDK(apiKey);
const result = await agent.run("Merhaba", { model: "kimi-k3.1-pro" });
console.log(result.error ?? result.output);
```

`result.history` konuşmayı içerir ve bir sonraki çalıştırmaya, başka bir sağlayıcıyla bile, aktarılabilir.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/kimi
```

## Yapılandırma

Sınıf, API anahtarını kurucusunda (constructor) alır; ortam değişkenlerini okumaz.

## İlgili paketler

- Kimi Code'u harici ajan olarak kullanmak için [kimi-code](kimi-code.md) paketini kurun.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/kimi/README.md)
- [Türkçe dizin](../INDEX.md)
