# @omp-provider-capabilities/anthropic

OMPv1 için, doğrudan HTTP çağrılarıyla çalışan Anthropic toplu işleri ve sunucu araçları. OMPv1'de yerleşik olan Watchdog Advisor'ın, katalog akışının ve sohbet prompt önbelleğinin yerini almaz.

## Araçlar

| Araç | İşlev |
|---|---|
| `anthropic_batch_submit` | Bir toplu iş gönderir ve iş kimliğini döndürür |
| `anthropic_batch_job` | `action` değerine göre: `list`, `status`, `results` veya `cancel` |
| `anthropic_advisor_call` | Advisor Tool (`advisor_20260301`): yürütücü model, tur sırasında bir danışman modele danışır. Watchdog Advisor değildir |
| `anthropic_tool_search_call` | Tool Search: araçlarınızı `tools` ile verin; ertelenmiş yüklemeyle gönderilirler |
| `anthropic_programmatic_call` | Programmatic Tool Calling: Claude, araçlarınızı kod yürütme ortamından çağırır |

Çağrılar ham yanıtı döndürür. Eklenti araçlarınızı çalıştırmaz: onları sizin çalıştırıp sonucu göndermeniz gerekir.

Paket ayrıca bir ajan döngüsü olan `AnthropicAgentSDK` sınıfını içerir. Kendi araçlarınızla veya geçmişle kullanıldığında Messages API'yi kullanır. Diğer durumlarda, kuruluysa `@anthropic-ai/claude-agent-sdk` kullanır: bu, Claude Code ortamıdır ve Read, Edit ve Bash gibi **kendi yerel araçlarıyla gelir**. Kurulu değilse yine Messages API'yi kullanır.

## Yapılandırma

| Değişken | Kullanım |
|---|---|
| `ANTHROPIC_API_KEY` | Tüm araçlar için zorunludur |

Varsayılan değerler: danışman ve ajan modeli olarak `claude-opus-5-6` (yürütücü Fable ya da Mythos 5.1 veya sonrasıysa danışman olarak `claude-fable-5-2`) ve `maxTokens` için 16000. İsteğe bağlı `effort` parametresi `output_config.effort` alanına karşılık gelir.

`batch.enabled` toplu iş araçlarını, `tools.enabled` ise diğerlerini kontrol eder. Bunları kapatmak için örneğin `omp plugin config set @omp-provider-capabilities/anthropic batch.enabled false` komutunu veya plugin ayarları ekranını kullanın ve OMP'yi yeniden başlatın. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {anthropic: {batch.enabled: false}}` ayarını tanımlayın.

## Sınırlamalar

- Opus 5.6 ve Fable, 30 günlük veri saklama gerektirir. Kuruluşunuz sıfır veri saklama kullanıyorsa `advisorModel: "claude-opus-5-5"` belirtin.
- İşler, prompt'ları ve sonuçlarıyla birlikte çalışma dizinindeki `.batch-store.json` dosyasına kaydedilir. Bu dosyayı sürüm denetimine eklemeyin.
- Claude Code oturumları için [claude-code](claude-code.md) paketini kullanın.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/anthropic
```

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/anthropic/README.md)
- [Türkçe dizin](../INDEX.md)
