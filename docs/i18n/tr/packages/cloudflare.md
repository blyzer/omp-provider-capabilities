# @omp-provider-capabilities/cloudflare

OMPv1 için kuyruk tabanlı, asenkron Cloudflare Workers AI toplu işleri.

## Araçlar

| Araç | İşlev |
|---|---|
| `cloudflare_batch_submit` | Bir toplu iş gönderir ve iş kimliğini döndürür. Her toplu iş tek bir model kabul eder |
| `cloudflare_batch_job` | `action` değerine göre: `list`, `status` veya `results` |

Paket ayrıca araç çağrıları yapan bir döngü olan `CloudflareAgentSDK` sınıfını dışa aktarır; varsayılan modeli `@cf/meta/llama-3.3-70b-instruct-fp8-fast` modelidir.

## Yapılandırma

| Değişken | Kullanım |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Zorunludur |
| `CLOUDFLARE_ACCOUNT_ID` | Zorunludur |

`batch.enabled` toplu iş araçlarını kontrol eder. Bunları kapatmak için `omp plugin config set @omp-provider-capabilities/cloudflare batch.enabled false` komutunu veya plugin ayarları ekranını kullanın ve OMP'yi yeniden başlatın. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {cloudflare: {batch.enabled: false}}` ayarını tanımlayın.

## Sınırlamalar

- Cloudflare, kuyruğa alınmış bir toplu işin iptal edilmesine izin vermez.
- Girdi, her modelin kendi toplu iş şemasına uyar: `gpt-oss`, `maxTokens` kabul etmez; Llama 3.3 ise mesajları tek bir prompt'ta birleştirilmiş olarak alır.
- İşler, prompt'ları ve sonuçlarıyla birlikte çalışma dizinindeki `.batch-store.json` dosyasına kaydedilir. Bu dosyayı sürüm denetimine eklemeyin.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/cloudflare
```

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/cloudflare/README.md)
- [Türkçe dizin](../INDEX.md)
