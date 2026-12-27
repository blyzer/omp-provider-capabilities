# @omp-provider-capabilities/xai

OMPv1 için xAI toplu işleri ve ajan tabanlı araçları.

## Araçlar

| Araç | İşlev |
|---|---|
| `xai_batch_submit` | Bir toplu iş gönderir ve iş kimliğini döndürür |
| `xai_batch_job` | `action` değerine göre: `list`, `status`, `results` veya `cancel` |
| `xai_agentic_call` | xAI'ın yerleşik araçlarıyla Responses API çağrısı |

xAI'ın bu indirime dahil ettiği modellerde toplu işler %20 indirimlidir.

`xai_agentic_call`, kod yürütmeyi varsayılan olarak etkinleştirir. Diğerleri isteğe bağlıdır: X Search, Collections Search (`collectionIds` gerektirir), Image Generation, uzak MCP ve Web Search. Web araması için OMPv1'in `web_search` aracını kullanmanız önerilir.

Paket ayrıca Responses API üzerinde araç çağrıları yapan bir döngü olan `xAIAgentSDK` sınıfını içerir; varsayılan modeli `grok-4.6` modelidir.

## Yapılandırma

| Değişken | Kullanım |
|---|---|
| `XAI_API_KEY` | Tüm araçlar için zorunludur |

`batch.enabled` toplu iş araçlarını, `tools.enabled` ise diğerlerini kontrol eder. Bunları kapatmak için örneğin `omp plugin config set @omp-provider-capabilities/xai batch.enabled false` komutunu veya plugin ayarları ekranını kullanın ve OMP'yi yeniden başlatın. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {xai: {batch.enabled: false}}` ayarını tanımlayın.

## Sınırlamalar

- **Uzak MCP araçları onay istenmeden çalışır.** Yalnızca güvendiğiniz sunucuları belirtin ve kapsamlarını `allowedTools` ile sınırlayın.
- İşler, prompt'ları ve sonuçlarıyla birlikte çalışma dizinindeki `.batch-store.json` dosyasına kaydedilir. Bu dosyayı sürüm denetimine eklemeyin.
- Grok Build'i harici ajan olarak kullanmak için [grok-build](grok-build.md) paketini kurun.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/xai
```

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/xai/README.md)
- [Türkçe dizin](../INDEX.md)
