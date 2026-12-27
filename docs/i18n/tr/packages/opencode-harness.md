# @omp-provider-capabilities/opencode-harness

OMPv1'den OpenCode uygulamasını, resmî `@opencode/sdk` aracılığıyla harici bir kodlama ajanı olarak kullanın.

## Araçlar

| Araç | İşlev |
|---|---|
| `opencode_spawn` | `task` ile verilen görev için bir OpenCode oturumu başlatır; `workspacePath` ve `model` isteğe bağlıdır |
| `opencode_status` | Durumu denetler; oturum sona erdiğinde yanıtı veya hatayı da içerir |
| `opencode_cancel` | Çalışan bir oturumu iptal eder |

OpenCode, bu bağdaştırıcının dışında bir sunucu modu (`opencode serve`) ve bir web arayüzü (`opencode web`) de sunar.

## Gereksinimler

- `@opencode/sdk` (isteğe bağlı peer bağımlılığı).
- Kurulu ve oturum açılmış OpenCode CLI'ı.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/opencode-harness
cd ~/.omp/plugins
npm install @opencode/sdk
```

SDK'yı `~/.omp/plugins` içine kurun: başka bir dizine kurarsanız plugin onu bulamaz.

## Ayarlar

`opencodeHarness.enabled` değeri `false` olduğunda paketin araçları kaydedilmez. Paketi kapatmak için `omp plugin config set @omp-provider-capabilities/opencode-harness opencodeHarness.enabled false` komutunu veya plugin ayarları ekranını kullanın ve OMP'yi yeniden başlatın. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {opencode-harness: {enabled: false}}` ayarını tanımlayın.

## Sınırlamalar

- `opencode_status` durumu, süreyi ve oturum sona erdiğinde ajanın yanıtını `output` alanında veya hatayı `error` alanında döndürür. Çalıştırma yarıda başarısız olursa `output` eksik olabilir.
- `usage`, alt ajanlarınkiler de dahil olmak üzere tüm model çağrılarının token'larını, `requests` alanında ise ajanların adımlarını toplar. OpenCode'un tahmin ettiği dolar cinsinden maliyeti de toplar. `inputTokens`, önbelleğe alınmış token'ları içermez.
- OpenCode yapılandırması ajanın izin istemesine yol açarsa, kimse yanıtlayamayacağı için **araçlar isteği reddeder** ve `opencode_status` isteği `declinedPermissions` alanında gösterir. Ajan bu izin olmadan devam eder. Bir şeye izin vermek için OpenCode yapılandırmasında onu `allow` olarak ayarlayın. Kullanıcıya yöneltilen sorular da yanıtlanmadan kapatılır.
- Koddan kullanıldığında `createOpenCodeAdapter()` yanıtınızı bekler: `status().pendingApprovals` değerini okuyup `approve()` ile yanıtlayın ya da `permissions: "decline"` veya `"approve"` verin. Onay yalnızca o istek için geçerlidir; bir isteği reddetmek aynı adımdaki diğerlerini de reddeder.
- Oturum, alt ajanları ve arka plandaki komutları da bitene kadar sürer. Yalnızca komutlar kaldıysa en fazla 10 dakika bekler, çünkü bir sunucu hiçbir zaman sonlanmaz; ardından OpenCode bunları durdurur. Bu süre koddan `shellWaitMs` ile değiştirilir.
- Modeli `model` ile, OpenCode'un kimliklerini kullanarak `sağlayıcı/model` biçiminde belirtin. Belirtmezseniz OpenCode yapılandırmasındaki model kullanılır.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/opencode-harness/README.md)
- [Türkçe dizin](../INDEX.md)
