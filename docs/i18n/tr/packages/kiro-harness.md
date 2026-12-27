# @omp-provider-capabilities/kiro-harness

OMPv1'den Kiro uygulamasını harici bir kodlama ajanı olarak kullanın. Bağdaştırıcı `kiro-cli acp` komutunu çalıştırır ve ajanla [harness](harness.md) paketindeki ACP istemcisi üzerinden iletişim kurar.

## Araçlar

| Araç | İşlev |
|---|---|
| `kiro_spawn` | `task` ile verilen görev için bir Kiro oturumu başlatır; `workspacePath` isteğe bağlıdır |
| `kiro_status` | Durumu denetler; oturum sona erdiğinde yanıtı veya hatayı da içerir |
| `kiro_cancel` | Çalışan bir oturumu iptal eder |

## Gereksinimler

- Kiro CLI'ı kurulu olmalı, CLI'da oturum açılmış olmalı ve `kiro-cli acp` komutu kullanılabilir olmalıdır.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/kiro-harness
```

## Yapılandırma

| Değişken | Kullanım |
|---|---|
| `KIRO_PATH` | `kiro-cli` PATH üzerinde değilse yürütülebilir dosyanın yolu |

`kiro-harness.enabled` değeri `false` olduğunda paketin araçları kaydedilmez. Paketi kapatmak için `omp plugin config set @omp-provider-capabilities/kiro-harness kiro-harness.enabled false` komutunu veya plugin ayarları ekranını kullanın ve OMP'yi yeniden başlatın. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {kiro-harness: {enabled: false}}` ayarını tanımlayın.

## Sınırlamalar

- Oturum, etkin bir stdio bağlantısına bağlıdır: OMP sonlanırsa ajan da sonlanır.
- `kiro_status` durumu, süreyi ve oturum sona erdiğinde ajanın yanıtını `output` alanında veya hatayı `error` alanında döndürür. Çalıştırma yarıda başarısız olursa `output` eksik olabilir. Token sayıları yalnızca ajan bildirirse görünür; bildirmezse değer 0 olur.
- Kimse yanıtlayamayacağı için araçlar ajanın izin isteklerini otomatik olarak reddeder ve `kiro_status` bunları `declinedPermissions` alanında gösterir. Ajanın bu izinlere ihtiyacı varsa bunları önceden kendi CLI'ında verin.
- Bir oturum yalnızca koddan, bağdaştırıcının `resume()` metoduyla sürdürülebilir.

## Diğer modlar

Kiro, CI/CD için bir headless mod sunar: `kiro-cli chat --no-interactive`.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/kiro-harness/README.md)
- [Türkçe dizin](../INDEX.md)
