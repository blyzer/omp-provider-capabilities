# @omp-provider-capabilities/kilo-code

OMPv1'den Kilo Code uygulamasını harici bir kodlama ajanı olarak kullanın. Bağdaştırıcı `kilo acp` komutunu çalıştırır ve ajanla [harness](harness.md) paketindeki ACP istemcisi üzerinden iletişim kurar.

## Araçlar

| Araç | İşlev |
|---|---|
| `kilo_code_spawn` | `task` ile verilen görev için bir Kilo Code oturumu başlatır; `workspacePath` isteğe bağlıdır |
| `kilo_code_status` | Durumu denetler; oturum sona erdiğinde yanıtı veya hatayı da içerir |
| `kilo_code_cancel` | Çalışan bir oturumu iptal eder |

## Gereksinimler

- Kilo Code CLI'ı kurulu olmalı, CLI'da oturum açılmış olmalı ve `kilo acp` komutu kullanılabilir olmalıdır.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/kilo-code
```

## Yapılandırma

| Değişken | Kullanım |
|---|---|
| `KILO_CODE_PATH` | `kilo` PATH üzerinde değilse yürütülebilir dosyanın yolu |

`kilo-code.enabled` değeri `false` olduğunda paketin araçları kaydedilmez. Paketi kapatmak için `omp plugin config set @omp-provider-capabilities/kilo-code kilo-code.enabled false` komutunu veya plugin ayarları ekranını kullanın ve OMP'yi yeniden başlatın. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {kilo-code: {enabled: false}}` ayarını tanımlayın.

## Sınırlamalar

- Oturum, etkin bir stdio bağlantısına bağlıdır: OMP sonlanırsa ajan da sonlanır.
- `kilo_code_status` durumu, süreyi ve oturum sona erdiğinde ajanın yanıtını `output` alanında veya hatayı `error` alanında döndürür. Çalıştırma yarıda başarısız olursa `output` eksik olabilir. Token sayıları yalnızca ajan bildirirse görünür; bildirmezse değer 0 olur.
- Kimse yanıtlayamayacağı için araçlar ajanın izin isteklerini otomatik olarak reddeder ve `kilo_code_status` bunları `declinedPermissions` alanında gösterir. Ajanın bu izinlere ihtiyacı varsa bunları önceden kendi CLI'ında verin.
- Bir oturum yalnızca koddan, bağdaştırıcının `resume()` metoduyla sürdürülebilir.

## Diğer modlar

Kilo Code ayrıca bir sunucu modu (`kilo serve`), mevcut bir sunucuya bağlanma (`kilo attach`) ve uzak relay (`kilo remote`) sunar. Kilo gateway'ini kendi ajan döngünüzde kullanmak için [kilo](kilo.md) sayfasına bakın.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/kilo-code/README.md)
- [Türkçe dizin](../INDEX.md)
