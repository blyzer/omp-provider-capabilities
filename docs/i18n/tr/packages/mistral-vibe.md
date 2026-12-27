# @omp-provider-capabilities/mistral-vibe

OMPv1'den Mistral Vibe uygulamasını harici bir kodlama ajanı olarak kullanın. Bağdaştırıcı, üreticinin ACP ikili dosyası olan `vibe-acp` programını çalıştırır ve onunla [harness](harness.md) paketindeki istemci üzerinden iletişim kurar. Mistral API'sinin toplu işleri ve araçları [mistral](mistral.md) paketindedir.

## Araçlar

| Araç | İşlev |
|---|---|
| `mistral_vibe_spawn` | `task` ile verilen görev için bir Mistral Vibe oturumu başlatır; `workspacePath` isteğe bağlıdır |
| `mistral_vibe_status` | Durumu denetler; oturum sona erdiğinde yanıtı veya hatayı da içerir |
| `mistral_vibe_cancel` | Çalışan bir oturumu iptal eder |

## Gereksinimler

`vibe` ve `vibe-acp` programlarını içeren Vibe CLI'ını kurun:

```sh
curl -LsSf https://mistral.ai/vibe/install.sh | bash
# ya da: uv tool install --python 3.14 mistral-vibe

command -v vibe-acp
```

Ardından tarayıcıyla veya bir API anahtarıyla kimlik doğrulamak için `vibe` komutunu bir kez çalıştırın. Vibe, yapılandırmasını `~/.vibe/` dizininde saklar.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/mistral-vibe
```

## Yapılandırma

| Değişken | Kullanım |
|---|---|
| `MISTRAL_VIBE_ACP_PATH` | `vibe-acp` PATH üzerinde değilse yürütülebilir dosyanın yolu |
| `VIBE_ACP_PATH` | Alternatif; yukarıdaki tanımlı değilse kullanılır |

`mistral-vibe.enabled` değeri `false` olduğunda paketin araçları kaydedilmez. Paketi kapatmak için `omp plugin config set @omp-provider-capabilities/mistral-vibe mistral-vibe.enabled false` komutunu veya plugin ayarları ekranını kullanın ve OMP'yi yeniden başlatın. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {mistral-vibe: {enabled: false}}` ayarını tanımlayın.

## Sınırlamalar

- Oturum, etkin bir stdio bağlantısına bağlıdır: OMP sonlanırsa ajan da sonlanır.
- `mistral_vibe_status` durumu, süreyi ve oturum sona erdiğinde ajanın yanıtını `output` alanında veya hatayı `error` alanında döndürür. Çalıştırma yarıda başarısız olursa `output` eksik olabilir. Token sayıları yalnızca ajan bildirirse görünür; bildirmezse değer 0 olur.
- Kimse yanıtlayamayacağı için araçlar ajanın izin isteklerini otomatik olarak reddeder ve `mistral_vibe_status` bunları `declinedPermissions` alanında gösterir. Ajanın bu izinlere ihtiyacı varsa bunları önceden kendi CLI'ında verin.
- Bir oturum yalnızca koddan, bağdaştırıcının `resume()` metoduyla sürdürülebilir.

## Üreticinin belgeleri

- [Vibe'ı başka IDE'lerde kullanma](https://docs.mistral.ai/vibe/code/use-vibe-in-other-ides)
- [ACP kurulumu](https://github.com/mistralai/mistral-vibe/blob/main/docs/acp-setup.md)

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/mistral-vibe/README.md)
- [Türkçe dizin](../INDEX.md)
