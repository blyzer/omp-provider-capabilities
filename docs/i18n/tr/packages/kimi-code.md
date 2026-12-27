# @omp-provider-capabilities/kimi-code

OMPv1'den Kimi Code uygulamasını harici bir kodlama ajanı olarak kullanın. Bağdaştırıcı `kimi acp` komutunu çalıştırır ve ajanla [harness](harness.md) paketindeki ACP istemcisi üzerinden iletişim kurar.

## Araçlar

| Araç | İşlev |
|---|---|
| `kimi_code_spawn` | `task` ile verilen görev için bir Kimi Code oturumu başlatır; `workspacePath` isteğe bağlıdır |
| `kimi_code_status` | Durumu denetler; oturum sona erdiğinde yanıtı veya hatayı da içerir |
| `kimi_code_cancel` | Çalışan bir oturumu iptal eder |

## Gereksinimler

- Kimi Code CLI'ı kurulu olmalı, CLI'da oturum açılmış olmalı ve `kimi acp` komutu kullanılabilir olmalıdır.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/kimi-code
```

## Yapılandırma

| Değişken | Kullanım |
|---|---|
| `KIMI_CODE_PATH` | `kimi` PATH üzerinde değilse yürütülebilir dosyanın yolu |

`kimi-code.enabled` değeri `false` olduğunda paketin araçları kaydedilmez. Paketi kapatmak için `omp plugin config set @omp-provider-capabilities/kimi-code kimi-code.enabled false` komutunu veya plugin ayarları ekranını kullanın ve OMP'yi yeniden başlatın. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {kimi-code: {enabled: false}}` ayarını tanımlayın.

## Sınırlamalar

- Oturum, etkin bir stdio bağlantısına bağlıdır: OMP sonlanırsa ajan da sonlanır.
- `kimi_code_status` durumu, süreyi ve oturum sona erdiğinde ajanın yanıtını `output` alanında veya hatayı `error` alanında döndürür. Çalıştırma yarıda başarısız olursa `output` eksik olabilir. Token sayıları yalnızca ajan bildirirse görünür; bildirmezse değer 0 olur.
- Kimse yanıtlayamayacağı için araçlar ajanın izin isteklerini otomatik olarak reddeder ve `kimi_code_status` bunları `declinedPermissions` alanında gösterir. Ajanın bu izinlere ihtiyacı varsa bunları önceden kendi CLI'ında verin.
- Bir oturum yalnızca koddan, bağdaştırıcının `resume()` metoduyla sürdürülebilir.

## Diğer modlar

Kimi Code ayrıca REST API ve WebSocket içeren bir web sunucusu (`kimi web`) ve bir headless mod (`kimi -p`) sunar. Kimi modellerini kendi ajan döngünüzde kullanmak için [kimi](kimi.md) sayfasına bakın.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/kimi-code/README.md)
- [Türkçe dizin](../INDEX.md)
