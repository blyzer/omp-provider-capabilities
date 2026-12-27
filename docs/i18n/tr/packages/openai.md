# @omp-provider-capabilities/openai

OMPv1 için OpenAI toplu işleri ve barındırılan araçları.

## Araçlar

| Araç | İşlev |
|---|---|
| `openai_batch_submit` | Bir toplu iş gönderir ve iş kimliğini döndürür. Her toplu iş tek bir model kabul eder |
| `openai_batch_job` | `action` değerine göre: `list`, `status`, `results` veya `cancel` |
| `openai_server_side_call` | OpenAI'ın barındırdığı araçlarla Responses API çağrısı |

Toplu işlerde %50 indirim vardır.

`openai_server_side_call`, Code Interpreter'ı varsayılan olarak etkinleştirir. Diğerleri isteğe bağlıdır: File Search (`vectorStoreIds` gerektirir), Image Generation, uzak MCP, Shell ve Web Search. Son ikisi için OMPv1'in `bash` ve `web_search` araçlarını kullanmanız önerilir.

Paket ayrıca Responses API üzerinde araç çağrıları yapan bir döngü olan `OpenAIAgentSDK` sınıfını içerir; varsayılan modeli `gpt-6.1-sol` modelidir. Her zaman kurucusuna (constructor) verilen anahtarla OpenAI'ın HTTP API'sini çağırır: `@openai/agents` kullanmaz ve isteğe bağlı bağımlılıklara ihtiyaç duymaz.

## Yapılandırma

| Değişken | Kullanım |
|---|---|
| `OPENAI_API_KEY` | Tüm araçlar için zorunludur |

`batch.enabled` toplu iş araçlarını, `tools.enabled` ise diğerlerini kontrol eder. Bunları kapatmak için örneğin `omp plugin config set @omp-provider-capabilities/openai batch.enabled false` komutunu veya plugin ayarları ekranını kullanın ve OMP'yi yeniden başlatın. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {openai: {batch.enabled: false}}` ayarını tanımlayın.

## Sınırlamalar

- **Uzak MCP araçları onay istenmeden çalışır.** Yalnızca güvendiğiniz sunucuları belirtin ve kapsamlarını `allowedTools` ile sınırlayın.
- İşler, prompt'ları ve sonuçlarıyla birlikte çalışma dizinindeki `.batch-store.json` dosyasına kaydedilir. Bu dosyayı sürüm denetimine eklemeyin.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/openai
```

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/openai/README.md)
- [Türkçe dizin](../INDEX.md)
