# @omp-provider-capabilities/grok-build

OMPv1'den Grok Build uygulamasını harici bir kodlama ajanı olarak kullanın. Bağdaştırıcı `grok agent stdio` komutunu çalıştırır ve ajanla [harness](harness.md) paketindeki ACP istemcisi üzerinden iletişim kurar.

## Araçlar

| Araç | İşlev |
|---|---|
| `grok_build_spawn` | `task` ile verilen görev için bir Grok Build oturumu başlatır; `workspacePath` isteğe bağlıdır |
| `grok_build_status` | Durumu denetler; oturum sona erdiğinde yanıtı veya hatayı da içerir |
| `grok_build_cancel` | Çalışan bir oturumu iptal eder |

## Gereksinimler

- Grok Build CLI'ı kurulu olmalı, CLI'da oturum açılmış olmalı ve `grok agent stdio` komutu kullanılabilir olmalıdır.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/grok-build
```

## Yapılandırma

| Değişken | Kullanım |
|---|---|
| `GROK_BUILD_PATH` | `grok` PATH üzerinde değilse yürütülebilir dosyanın yolu |

`grok-build.enabled` değeri `false` olduğunda paketin araçları kaydedilmez. Paketi kapatmak için `omp plugin config set @omp-provider-capabilities/grok-build grok-build.enabled false` komutunu veya plugin ayarları ekranını kullanın ve OMP'yi yeniden başlatın. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {grok-build: {enabled: false}}` ayarını tanımlayın.

## Sınırlamalar

- Oturum, etkin bir stdio bağlantısına bağlıdır: OMP sonlanırsa ajan da sonlanır.
- `grok_build_status` durumu, süreyi ve oturum sona erdiğinde ajanın yanıtını `output` alanında veya hatayı `error` alanında döndürür. Çalıştırma yarıda başarısız olursa `output` eksik olabilir. Token sayıları yalnızca ajan bildirirse görünür; bildirmezse değer 0 olur.
- Kimse yanıtlayamayacağı için araçlar ajanın izin isteklerini otomatik olarak reddeder ve `grok_build_status` bunları `declinedPermissions` alanında gösterir. Ajanın bu izinlere ihtiyacı varsa bunları önceden kendi CLI'ında verin.
- Bir oturum yalnızca koddan, bağdaştırıcının `resume()` metoduyla sürdürülebilir.

## Diğer modlar

Grok Build, OMP'den bağımsız çalıştırma için bir WebSocket sunucusu (`grok agent serve`), bir WebSocket relay'i ve bir headless mod (`grok -p`) sunar. Komutları [harness](harness.md) sayfasında bulabilirsiniz.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/grok-build/README.md)
- [Türkçe dizin](../INDEX.md)
