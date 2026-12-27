# @omp-provider-capabilities/google-adk

OMPv1'den, Google'ın resmî Agent Development Kit'i (`@google/adk`) aracılığıyla arka planda bir Gemini modeline danışın. Bu paket, OMPv1'in yerleşik olarak desteklediği Google Antigravity değildir.

## Araçlar

| Araç | İşlev |
|---|---|
| `google_adk_spawn` | `task` ile verilen görev için bir oturum başlatır; `model` ile isteğe bağlı olarak bir Gemini model kimliği verilebilir |
| `google_adk_status` | Durumu denetler; oturum sona erdiğinde yanıtı veya hatayı da içerir |
| `google_adk_cancel` | Çalışan bir oturumu iptal eder |

Aynı anda birden fazla oturum çalıştırabilir ve her birini ayrı ayrı iptal edebilirsiniz.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/google-adk
```

Bu komut `@google/adk` paketini de kurar. Diğer eklentiler ona müdahale etmesin diye `@google/adk` ayrı bir süreçte çalışır.

## Yapılandırma

Şu değişkenlerden birini tanımlayın: `GOOGLE_GENAI_API_KEY`, `GOOGLE_API_KEY` veya `GEMINI_API_KEY`.

`googleAdk.enabled` değeri `false` olduğunda paketin araçları kaydedilmez. Paketi kapatmak için `omp plugin config set @omp-provider-capabilities/google-adk googleAdk.enabled false` komutunu veya plugin ayarları ekranını kullanın ve OMP'yi yeniden başlatın. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {google-adk: {enabled: false}}` ayarını tanımlayın.

## Sınırlamalar

- **Yalnızca metin**: ajanın hiçbir aracı yoktur. Dosya okuyamaz, kod değiştiremez ve komut çalıştıramaz.
- Model yalnızca `task` metnini görür; bu yüzden gereken tüm bağlamı bu metne ekleyin.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/google-adk/README.md)
- [Türkçe dizin](../INDEX.md)
