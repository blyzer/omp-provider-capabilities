# @omp-provider-capabilities/kilo

60'tan fazla sağlayıcının 500'den fazla modelini bir araya getiren Kilo gateway'i için, kendi kodunuzdan içe aktarmanız amacıyla hazırlanmış ajan döngüsü. OMP aracı kaydetmez ve sohbete model eklemez: OMPv1 bu sağlayıcıyı zaten yerleşik olarak içerir. Marketplace'te yer almaz ve `scripts/install.sh` tarafından da kurulmaz.

## Neleri dışa aktarır?

- **`KiloAgentSDK`**: kendi araçlarınızla çok turlu bir ajan döngüsü çalıştırır. Varsayılan model `kilo-auto/efficient` modelidir.
- `KILO_PROVIDER_ID`: sağlayıcının kimliği.

```typescript
import { KiloAgentSDK } from "@omp-provider-capabilities/kilo";

const agent = new KiloAgentSDK(apiKey);
const result = await agent.run("Merhaba", { model: "kilo-auto/efficient" });
console.log(result.error ?? result.output);
```

`result.history` konuşmayı içerir ve bir sonraki çalıştırmaya, başka bir sağlayıcıyla bile, aktarılabilir.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/kilo
```

## Yapılandırma

Sınıf, API anahtarını kurucusunda (constructor) alır; ortam değişkenlerini okumaz.

## İlgili paketler

- Kilo Code'u harici ajan olarak kullanmak için [kilo-code](kilo-code.md) paketini kurun.
- Kilo'nun ücretsiz modellerini hesap açmadan kullanmak için [anonymous-providers](anonymous-providers.md) sayfasına bakın.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/kilo/README.md)
- [Türkçe dizin](../INDEX.md)
