# @omp-provider-capabilities/devin

Kendi kodunuzdan içe aktarabileceğiniz Devin paketi. OMP aracı kaydetmez ve sohbete model eklemez: OMPv1 bu sağlayıcıyı zaten yerleşik olarak içerir. Marketplace'te yer almaz ve `scripts/install.sh` tarafından da kurulmaz.

## Neleri dışa aktarır?

- **`DevinAgentSDK`**: ortak `AgentSDK` arayüzünü uygular, ancak Devin'in herkese açık bir sohbet API'si yoktur. Bu yüzden `isAvailable()` `false` döndürür; `run()` ise hiçbir şey göndermeden durumu açıklayan bir hatayla yanıt verir.
- `DEVIN_PROVIDER_ID`: sağlayıcının kimliği.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/devin
```

## Yapılandırma

Anahtar veya ortam değişkeni gerektirmez.

## Bunun yerine ne kullanmalısınız?

OMPv1'de yerleşik olan ve SWE modellerine erişim sağlayan Devin sağlayıcısını kullanın.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/devin/README.md)
- [Türkçe dizin](../INDEX.md)
