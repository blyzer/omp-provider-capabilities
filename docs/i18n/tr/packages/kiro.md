# @omp-provider-capabilities/kiro

Kendi kodunuzdan içe aktarabileceğiniz Kiro paketi. OMP aracı kaydetmez ve sohbete model eklemez: OMPv1 bu sağlayıcıyı zaten yerleşik olarak içerir. Marketplace'te yer almaz ve `scripts/install.sh` tarafından da kurulmaz.

## Neleri dışa aktarır?

- **`KiroAgentSDK`**: ortak `AgentSDK` arayüzünü uygular, ancak Kiro'nun herkese açık bir sohbet API'si yoktur. Bu yüzden `isAvailable()` `false` döndürür; `run()` ise hiçbir şey göndermeden durumu açıklayan bir hatayla yanıt verir.
- `KIRO_PROVIDER_ID`: sağlayıcının kimliği.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/kiro
```

## Yapılandırma

Anahtar veya ortam değişkeni gerektirmez.

## Bunun yerine ne kullanmalısınız?

- Sohbet için OMPv1'de yerleşik olan Kiro sağlayıcısını kullanın.
- Kiro'yu harici ajan olarak kullanmak için [kiro-harness](kiro-harness.md) paketini kurun.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/kiro/README.md)
- [Türkçe dizin](../INDEX.md)
