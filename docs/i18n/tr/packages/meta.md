# @omp-provider-capabilities/meta

Meta'nın Muse modelleri (Spark, Wonder ve Ember) için, kendi kodunuzdan içe aktarmanız amacıyla hazırlanmış ajan döngüsü. OMP aracı kaydetmez ve sohbete model eklemez: OMPv1 bu sağlayıcıyı zaten yerleşik olarak içerir. Marketplace'te yer almaz ve `scripts/install.sh` tarafından da kurulmaz.

## Neleri dışa aktarır?

- **`MetaAgentSDK`**: kendi araçlarınızla çok turlu bir ajan döngüsü çalıştırır. Varsayılan model `muse-spark-1.3` modelidir.
- `META_PROVIDER_ID`: sağlayıcının kimliği.

```typescript
import { MetaAgentSDK } from "@omp-provider-capabilities/meta";

const agent = new MetaAgentSDK(apiKey);
const result = await agent.run("Merhaba", { model: "muse-spark-1.3" });
console.log(result.error ?? result.output);
```

`result.history` konuşmayı içerir ve bir sonraki çalıştırmaya, başka bir sağlayıcıyla bile, aktarılabilir.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/meta
```

## Yapılandırma

Sınıf, API anahtarını kurucusunda (constructor) alır; ortam değişkenlerini okumaz.

## İlgili paketler

- Muse Code'u harici ajan olarak kullanmak için [muse-code-harness](muse-code-harness.md) paketini kurun.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/meta/README.md)
- [Türkçe dizin](../INDEX.md)
