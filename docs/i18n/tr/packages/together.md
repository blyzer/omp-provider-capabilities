# @omp-provider-capabilities/together

OMPv1 için Together AI toplu işleri; çok çeşitli açık kaynaklı modellere erişim sağlar.

## Araçlar

| Araç | İşlev |
|---|---|
| `together_batch_submit` | Bir toplu iş gönderir ve iş kimliğini döndürür. Her toplu iş tek bir model kabul eder |
| `together_batch_job` | `action` değerine göre: `list`, `status`, `results` veya `cancel` |

Paket ayrıca araç çağrıları yapan bir döngü olan `TogetherAgentSDK` sınıfını dışa aktarır; varsayılan modeli `zai-org/GLM-5.3-Flash` modelidir.

## Yapılandırma

| Değişken | Kullanım |
|---|---|
| `TOGETHER_API_KEY` | Zorunludur |

`batch.enabled` toplu iş araçlarını kontrol eder. Bunları kapatmak için `omp plugin config set @omp-provider-capabilities/together batch.enabled false` komutunu veya plugin ayarları ekranını kullanın ve OMP'yi yeniden başlatın. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {together: {batch.enabled: false}}` ayarını tanımlayın.

## Sınırlamalar

- Sohbet modellerinde toplu iş indirimi yoktur. Avantajı, toplu işlerin ayrı hız sınırları (rate limit) kullanmasıdır.
- İşler, prompt'ları ve sonuçlarıyla birlikte çalışma dizinindeki `.batch-store.json` dosyasına kaydedilir. Bu dosyayı sürüm denetimine eklemeyin.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/together
```

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/together/README.md)
- [Türkçe dizin](../INDEX.md)
