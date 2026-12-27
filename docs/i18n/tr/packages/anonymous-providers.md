# @omp-provider-capabilities/anonymous-providers

`registerProvider` aracılığıyla OMPv1'e hesap gerektirmeyen model sağlayıcıları ekler. Proxy kullanmaz ve kimlik bilgisi saklamaz. **Tüm sağlayıcılar, siz açana kadar kapalıdır.**

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/anonymous-providers
```

Marketplace'te yer almaz ve `scripts/install.sh` tarafından da kurulmaz: adıyla kurmanız gerekir.

## Bir sağlayıcıyı açma

`~/.omp/agent/config.yml` dosyasında `anonymous.<name>.enabled` ayarına boolean `true` değerini verin:

```yaml
# ~/.omp/agent/config.yml
ompProviderCapabilities:
  anonymous:
    kilo:
      enabled: true
```

Bir ortam değişkeni de kullanabilirsiniz:

```sh
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_KILO_ENABLED=true     # Kilo'nun ücretsiz modelleri
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_AIHORDE_ENABLED=true  # AI Horde
```

`"yes"` dizesi dahil olmak üzere başka her değer sağlayıcıyı kapalı bırakır. Değişiklik, OMP'yi bir sonraki başlatışınızda geçerli olur. Açık olan sağlayıcıların gizlilik bildirimi, OMP başlatıldıktan sonraki ilk oturumun başında gösterilir.

OMP 19.0.1'de `omp --model kilo-anon/<id>`, `:free` ile bitenler gibi iki nokta üst üste içeren kimlikleri bulamaz. Bu seçenekle `kilo-anon/kilo-auto/free` kullanın veya modeli bir oturum içinde `/model` ile seçin.

## Sağlayıcılar

| Sağlayıcı | OMP'deki adı | Modeller | Gizlilik | Sınırlar |
|---|---|---|---|---|
| Kilo Gateway, ücretsiz modeller | `kilo-anon` | Yalnızca listede `isFree: true` ile işaretlenen ve metin üreten modeller | Kilo istekleri kaydeder ve model eğitmek için kullanabilir | IP adresi başına sınır vardır, sayısı yayımlanmamıştır; ücretsiz modeller birkaç saat içinde değişebilir |
| AI Horde | `aihorde-anon` | En az 16.000 token bağlamı olan metin modelleri | Prompt'lar gönüllülerin bilgisayarlarına gider; prompt'lar ve IP adresi toplanır | Kuyrukta en düşük öncelik; kullanılabilir bilgisayarlar değişir |
| LLM7 | `llm7-anon` | Yok | Doğrulanmadı | **Engellendi**: anonim erişimin koşullarına ilişkin resmî bir metin bulunamadı |

## Açmadan önce

- **Gizli kod veya veri göndermeyin.**
- **Kilo**: [koşulları](https://kilo.ai/terms), kaynak kod dahil olmak üzere gönderdiğiniz her şeyi Kilo'nun hizmetlerini geliştirmek için kullanmasına izin verir. Sunduğu ücretsiz NVIDIA modelleri yalnızca deneme amaçlıdır; bunlara kişisel veya gizli veri gönderilmemelidir.
- **AI Horde**: [koşullarını](https://aihorde.net/terms) ve [gizlilik politikasını](https://aihorde.net/privacy) okuyun. Kripto para ile ilgili kullanımları ve kolluk kuvvetlerine fayda sağlayan kullanımları yasaklar; kullanıcıların 13 yaşından büyük olmasını şart koşar.

## Güvenceler

- **Ücretsizden ücretliye asla geçmez**: yalnızca listenin kendisinin ücretsiz olarak işaretlediği modeller kaydedilir.
- **Kataloğu sessizce boşaltmaz**: sunucu yanıt vermezse veya geçersiz bir yanıt dönerse hata bildirilir ve OMPv1 önbellekteki listeyi 24 saat boyunca korur.
- **Yapılandırmanızın üzerine yazmaz**: adı veya bağlantısı `models.yml` dosyanızda zaten bulunan sağlayıcıları atlar.
- **Yalnızca HTTPS**; testler için kullanılan loopback adresleri hariç.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/anonymous-providers/README.md)
- [Türkçe dizin](../INDEX.md)
