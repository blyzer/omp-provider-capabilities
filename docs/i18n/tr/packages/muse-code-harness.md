# @omp-provider-capabilities/muse-code-harness

OMPv1'den Meta'nın Muse Code uygulamasını, resmî `@muse-code/sdk` ve MSP (Muse Session Protocol) protokolü aracılığıyla harici bir kodlama ajanı olarak kullanın.

## Araçlar

| Araç | İşlev |
|---|---|
| `muse_code_spawn` | `task` ile verilen görev için bir Muse Code oturumu başlatır; `workspacePath` ve `model` isteğe bağlıdır |
| `muse_code_status` | Durumu denetler; oturum sona erdiğinde yanıtı veya hatayı da içerir |
| `muse_code_cancel` | Çalışan bir oturumu iptal eder |

Muse modellerini kendi ajan döngünüzde kullanmak için [meta](meta.md) sayfasına bakın.

## Gereksinimler

- `@muse-code/sdk` (isteğe bağlı peer bağımlılığı).
- Kurulu ve oturum açılmış Muse Code CLI'ı (`muse`).

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/muse-code-harness
cd ~/.omp/plugins
npm install @muse-code/sdk
```

SDK'yı `~/.omp/plugins` içine kurun: başka bir dizine kurarsanız plugin onu bulamaz.

## Ayarlar

`museCodeHarness.enabled` değeri `false` olduğunda paketin araçları kaydedilmez. Paketi kapatmak için `omp plugin config set @omp-provider-capabilities/muse-code-harness museCodeHarness.enabled false` komutunu veya plugin ayarları ekranını kullanın ve OMP'yi yeniden başlatın. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {muse-code-harness: {enabled: false}}` ayarını tanımlayın.

## Sınırlamalar

- `muse_code_status` durumu, süreyi ve oturum sona erdiğinde ajanın yanıtını `output` alanında veya hatayı `error` alanında döndürür. Çalıştırma yarıda başarısız olursa `output` eksik olabilir.
- **Araçlar Muse Code'dan gelen izin isteklerini reddeder**, çünkü bunları kimse yanıtlayamaz; `muse_code_status` bu istekleri `declinedPermissions` alanında gösterir. Tümünü size sorulmadan onaylamak için `omp plugin config set @omp-provider-capabilities/muse-code-harness museCodeHarness.permissions approve` komutunu kullanın ve OMP'yi yeniden başlatın. Bu ayar tüm projelerinizde geçerlidir; yalnızca hepsi için kabul edilebilir buluyorsanız yapın. Bir projenin dosyaları ve ortam değişkenleri bu ayarı değiştiremez. Bir projenin `.env` dosyaları, OMP dosyalarının nerede bulunduğunu belirleyen `HOME` veya `XDG_DATA_HOME` gibi bir değişken tanımlıyorsa istekler o projede her zaman reddedilir. OMP dosyalarını `~/.omp` dışında tutuyorsanız Linux'ta `/fork` veya `/restart` sonrasında da aynısı geçerlidir. `PI_CODING_AGENT_DIR` göreli bir yol içeriyorsa ya da `XDG_DATA_HOME` OMP dosyaları bulunan bir klasöre götüren göreli bir yol içeriyorsa bu, her sistemde geçerlidir. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {muse-code-harness: {permissions: approve}}` ayarını tanımlayın. Bir ilkenin yalnızca bir insana bıraktığı istekler yine de reddedilir.
- Koddan kullanıldığında `createMuseCodeAdapter()` yanıtınızı bekler: `status().pendingApprovals` değerini okuyup `approve()` ile yanıtlayın ya da `permissions: "decline"` veya `"approve"` verin.
- Modeli `model` ile, Muse Code'un kimliklerini kullanarak belirtin. Belirtmezseniz Muse Code kendi varsayılan modelini kullanır.
- Kimse yanıtlayamayacağı için ajan soru sormak üzere durmaz.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/muse-code-harness/README.md)
- [Türkçe dizin](../INDEX.md)
