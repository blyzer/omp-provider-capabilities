# @omp-provider-capabilities/qwen

OMPv1 için, OpenAI uyumlu API üzerinden çalışan Qwen (Alibaba/Dashscope) toplu işleri.

## Araçlar

| Araç | İşlev |
|---|---|
| `qwen_batch_submit` | Bir toplu iş gönderir ve iş kimliğini döndürür. Her toplu iş tek bir model kabul eder |
| `qwen_batch_job` | `action` değerine göre: `list`, `status`, `results` veya `cancel` |

Toplu işlerde %50 indirim vardır ve 256K bağlam desteklenir.

Paket ayrıca araç çağrıları yapan bir döngü olan `QwenAgentSDK` sınıfını dışa aktarır; varsayılan modeli `qwen3.7-plus` modelidir.

## Yapılandırma

| Değişken | Kullanım |
|---|---|
| `DASHSCOPE_API_KEY` | Zorunludur |
| `DASHSCOPE_BATCH_BASE_URL` | İsteğe bağlıdır: toplu iş uç noktasını değiştirir |

Anahtarlar bölgeye özgüdür. Varsayılan olarak Pekin uç noktası kullanılır; anahtarınız Singapur bölgesine aitse şunu tanımlayın:

```sh
export DASHSCOPE_BATCH_BASE_URL=https://dashscope-intl.aliyuncs.com/compatible-mode
```

`batch.enabled` toplu iş araçlarını kontrol eder. Bunları kapatmak için `omp plugin config set @omp-provider-capabilities/qwen batch.enabled false` komutunu veya plugin ayarları ekranını kullanın ve OMP'yi yeniden başlatın. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {qwen: {batch.enabled: false}}` ayarını tanımlayın.

## Sınırlamalar

- İşler, prompt'ları ve sonuçlarıyla birlikte çalışma dizinindeki `.batch-store.json` dosyasına kaydedilir. Bu dosyayı sürüm denetimine eklemeyin.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/qwen
```

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/qwen/README.md)
- [Türkçe dizin](../INDEX.md)
