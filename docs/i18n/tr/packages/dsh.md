# @omp-provider-capabilities/dsh

OMPv1'den DeepSeek Harness (DSH) uygulamasını harici bir kodlama ajanı olarak kullanın. Bağdaştırıcı `dsh acp` komutunu çalıştırır ve ajanla [harness](harness.md) paketindeki ACP istemcisi üzerinden iletişim kurar.

## Araçlar

| Araç | İşlev |
|---|---|
| `dsh_spawn` | `task` ile verilen görev için bir DeepSeek Harness (DSH) oturumu başlatır; `workspacePath` isteğe bağlıdır |
| `dsh_status` | Durumu denetler; oturum sona erdiğinde yanıtı veya hatayı da içerir |
| `dsh_cancel` | Çalışan bir oturumu iptal eder |

## Gereksinimler

- DeepSeek Harness (DSH) CLI'ı kurulu olmalı, CLI'da oturum açılmış olmalı ve `dsh acp` komutu kullanılabilir olmalıdır.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/dsh
```

## Yapılandırma

| Değişken | Kullanım |
|---|---|
| `DSH_PATH` | `dsh` PATH üzerinde değilse yürütülebilir dosyanın yolu |

`dsh.enabled` değeri `false` olduğunda paketin araçları kaydedilmez. Paketi kapatmak için `omp plugin config set @omp-provider-capabilities/dsh dsh.enabled false` komutunu veya plugin ayarları ekranını kullanın ve OMP'yi yeniden başlatın. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {dsh: {enabled: false}}` ayarını tanımlayın.

## Sınırlamalar

- Oturum, etkin bir stdio bağlantısına bağlıdır: OMP sonlanırsa ajan da sonlanır.
- `dsh_status` durumu, süreyi ve oturum sona erdiğinde ajanın yanıtını `output` alanında veya hatayı `error` alanında döndürür. Çalıştırma yarıda başarısız olursa `output` eksik olabilir. Token sayıları yalnızca ajan bildirirse görünür; bildirmezse değer 0 olur.
- Kimse yanıtlayamayacağı için araçlar ajanın izin isteklerini otomatik olarak reddeder ve `dsh_status` bunları `declinedPermissions` alanında gösterir. Ajanın bu izinlere ihtiyacı varsa bunları önceden kendi CLI'ında verin.
- Bir oturum yalnızca koddan, bağdaştırıcının `resume()` metoduyla sürdürülebilir.

## Diğer modlar

CI/CD veya arka plan görevleri için `dsh --profile headless` kullanın. Komutları [harness](harness.md) sayfasında bulabilirsiniz. DeepSeek modellerini kendi ajan döngünüzde kullanmak için [deepseek](deepseek.md) sayfasına bakın.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/dsh/README.md)
- [Türkçe dizin](../INDEX.md)
