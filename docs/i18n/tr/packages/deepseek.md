# @omp-provider-capabilities/deepseek

DeepSeek modelleri için, kendi kodunuzdan içe aktarmanız amacıyla hazırlanmış ajan döngüsü. OMP aracı kaydetmez ve sohbete model eklemez: OMPv1 bu sağlayıcıyı zaten yerleşik olarak içerir. Marketplace'te yer almaz ve `scripts/install.sh` tarafından da kurulmaz.

## Neleri dışa aktarır?

- **`DeepSeekAgentSDK`**: kendi araçlarınızla çok turlu bir ajan döngüsü çalıştırır. Varsayılan model `deepseek-v4-pro` modelidir.
- `DEEPSEEK_PROVIDER_ID`: sağlayıcının kimliği.

```typescript
import { DeepSeekAgentSDK } from "@omp-provider-capabilities/deepseek";

const agent = new DeepSeekAgentSDK(apiKey);
const result = await agent.run("Merhaba", { model: "deepseek-v4-pro" });
console.log(result.error ?? result.output);
```

`result.history` konuşmayı içerir ve bir sonraki çalıştırmaya, başka bir sağlayıcıyla bile, aktarılabilir.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/deepseek
```

## Yapılandırma

Sınıf, API anahtarını kurucusunda (constructor) alır; ortam değişkenlerini okumaz.

## İlgili paketler

- DeepSeek Harness'i harici ajan olarak kullanmak için [dsh](dsh.md) paketini kurun.

Başka bir sağlayıcıyla başlamış bir konuşmayı araçlarla sürdürürseniz sınıf, akıl yürütmeyi (reasoning) kapatır; çünkü DeepSeek, kendi akıl yürütme içeriğini taşımayan önceki turları reddeder.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/deepseek/README.md)
- [Türkçe dizin](../INDEX.md)
