# @omp-provider-capabilities/openrouter

OMPv1 için OpenRouter toplu işleri ve sunucu araçları; 640'tan fazla modele erişim sağlar.

## Araçlar

| Araç | İşlev |
|---|---|
| `openrouter_batch_submit` | Bir toplu iş gönderir ve iş kimliğini döndürür. Her toplu iş tek bir model kabul eder |
| `openrouter_batch_job` | `action` değerine göre: `list`, `status`, `results` veya `cancel` |
| `openrouter_server_side_call` | Sunucu araçlarıyla Responses API çağrısı (beta) |

Toplu işlerde genellikle %50 indirim vardır.

`openrouter_server_side_call` içindeki tüm araçlar varsayılan olarak kapalıdır:

- **Advisor** ve **Subagent**, `advisorModel` veya `subagentModel` ile bir model belirttiğinizde etkinleşir.
- **Fusion**, **Web Fetch**, **Image Generation**, **Shell** ve **Web Search** kendi parametreleriyle etkinleştirilir. Son ikisi için OMPv1'in `bash` ve `web_search` araçlarını kullanmanız önerilir.

Paket ayrıca araç çağrıları yapan bir döngü olan `OpenRouterAgentSDK` sınıfını dışa aktarır; varsayılan modeli `anthropic/claude-sonnet-5.6` modelidir.

## Yapılandırma

| Değişken | Kullanım |
|---|---|
| `OPENROUTER_API_KEY` | Tüm araçlar için zorunludur |

`batch.enabled` toplu iş araçlarını, `tools.enabled` ise diğerlerini kontrol eder. Bunları kapatmak için örneğin `omp plugin config set @omp-provider-capabilities/openrouter batch.enabled false` komutunu veya plugin ayarları ekranını kullanın ve OMP'yi yeniden başlatın. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {openrouter: {batch.enabled: false}}` ayarını tanımlayın.

## Sınırlamalar

- Modelin toplu işler için bir varyantı olmalıdır.
- OpenRouter, iptal özelliğini kuruluş bazında etkinleştirir. OpenAI tarafından çalıştırılmayan bir toplu işi iptal ederseniz tamamlanmış sonuçları kaybedersiniz ve bunlar yine de ücretlendirilir.
- Fusion birden fazla modele danışır ve her biri için ücret alır.
- İşler, prompt'ları ve sonuçlarıyla birlikte çalışma dizinindeki `.batch-store.json` dosyasına kaydedilir. Bu dosyayı sürüm denetimine eklemeyin.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/openrouter
```

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/openrouter/README.md)
- [Türkçe dizin](../INDEX.md)
