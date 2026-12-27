# @omp-provider-capabilities/mistral

OMPv1 için Mistral toplu işleri ve yerleşik araçları.

## Araçlar

| Araç | İşlev |
|---|---|
| `mistral_batch_submit` | Bir toplu iş gönderir ve iş kimliğini döndürür. Her toplu iş tek bir model kabul eder |
| `mistral_batch_job` | `action` değerine göre: `list`, `status`, `results` veya `cancel` |
| `mistral_agent_call` | Yerleşik araçlarla Conversations API çağrısı |

Toplu işlerde %50 indirim vardır.

`mistral_agent_call`, Code Interpreter'ı varsayılan olarak etkinleştirir. Diğerleri isteğe bağlıdır: Image Generation, Document Library (`libraryIds`), Connectors (`connectorIds`) ve Web Search. Web araması için OMPv1'in `web_search` aracını kullanmanız önerilir. Çağrılar Mistral'da saklanmaz. Connectors, eski `mcp` seçeneğinin yerini alır.

Paket ayrıca Chat Completions üzerinde araç çağrıları yapan bir döngü olan `MistralAgentSDK` sınıfını içerir; varsayılan modeli `mistral-large-latest` modelidir.

## Yapılandırma

| Değişken | Kullanım |
|---|---|
| `MISTRAL_API_KEY` | Tüm araçlar için zorunludur |

`batch.enabled` toplu iş araçlarını, `tools.enabled` ise diğerlerini kontrol eder. Bunları kapatmak için örneğin `omp plugin config set @omp-provider-capabilities/mistral batch.enabled false` komutunu veya plugin ayarları ekranını kullanın ve OMP'yi yeniden başlatın. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {mistral: {batch.enabled: false}}` ayarını tanımlayın.

## Sınırlamalar

- İşler, prompt'ları ve sonuçlarıyla birlikte çalışma dizinindeki `.batch-store.json` dosyasına kaydedilir. Bu dosyayı sürüm denetimine eklemeyin.
- Vibe kodlama ajanını kullanmak için [mistral-vibe](mistral-vibe.md) paketini kurun.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/mistral
```

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/mistral/README.md)
- [Türkçe dizin](../INDEX.md)
