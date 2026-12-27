# @omp-provider-capabilities/copilot

OMPv1'den GitHub Copilot uygulamasını, resmî `@microsoft/copilot-sdk` aracılığıyla harici bir kodlama ajanı olarak kullanın.

## Araçlar

| Araç | İşlev |
|---|---|
| `copilot_spawn` | `task` ile verilen görev için bir GitHub Copilot oturumu başlatır; `workspacePath` ve `model` isteğe bağlıdır |
| `copilot_status` | Durumu denetler; oturum sona erdiğinde yanıtı veya hatayı da içerir |
| `copilot_cancel` | Çalışan bir oturumu iptal eder |

Paketi kendi kodunuzdan da kullanabilirsiniz:

```typescript
import { createCopilotAdapter } from "@omp-provider-capabilities/copilot";

const adapter = createCopilotAdapter({ permissions: "decline" });
const session = await adapter.start({
  task: "Implement a binary search tree",
  workspacePath: "/path/to/project",
});

for await (const event of adapter.events(session)) {
  console.log(event.type, event);
}

await adapter.dispose();
```

## Gereksinimler

- `@microsoft/copilot-sdk` (isteğe bağlı peer bağımlılığı). Eksikse oturum, nasıl kurulacağını belirten bir hatayla başarısız olur.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/copilot
cd ~/.omp/plugins
npm install @microsoft/copilot-sdk
```

SDK'yı `~/.omp/plugins` içine kurun: başka bir dizine kurarsanız plugin onu bulamaz.

## Ayarlar

`copilot.enabled` değeri `false` olduğunda paketin araçları kaydedilmez. Paketi kapatmak için `omp plugin config set @omp-provider-capabilities/copilot copilot.enabled false` komutunu veya plugin ayarları ekranını kullanın ve OMP'yi yeniden başlatın. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {copilot: {enabled: false}}` ayarını tanımlayın.

## Sınırlamalar

- `copilot_status` durumu, süreyi ve oturum sona erdiğinde ajanın yanıtını `output` alanında veya hatayı `error` alanında döndürür. Çalıştırma yarıda başarısız olursa `output` eksik olabilir.
- `usage`, alt ajanlarınkiler de dahil olmak üzere tüm model çağrılarının token'larını ve isteklerini toplar. `inputTokens`, önbelleğe alınmış token'ları içerir. Maliyet yer almaz, çünkü Copilot bunu dolar cinsinden bildirmez.
- **Araçlar Copilot'tan gelen izin isteklerini reddeder**, çünkü bunları kimse yanıtlayamaz; `copilot_status` bu istekleri `declinedPermissions` alanında gösterir. Tümünü size sorulmadan onaylamak için `omp plugin config set @omp-provider-capabilities/copilot copilot.permissions approve` komutunu kullanın ve OMP'yi yeniden başlatın. Bu ayar tüm projelerinizde geçerlidir; yalnızca hepsi için kabul edilebilir buluyorsanız yapın. Bir projenin dosyaları ve ortam değişkenleri bu ayarı değiştiremez. Bir projenin `.env` dosyaları, OMP dosyalarının nerede bulunduğunu belirleyen `HOME` veya `XDG_DATA_HOME` gibi bir değişken tanımlıyorsa istekler o projede her zaman reddedilir. OMP dosyalarını `~/.omp` dışında tutuyorsanız Linux'ta `/fork` veya `/restart` sonrasında da aynısı geçerlidir. `PI_CODING_AGENT_DIR` göreli bir yol içeriyorsa ya da `XDG_DATA_HOME` OMP dosyaları bulunan bir klasöre götüren göreli bir yol içeriyorsa bu, her sistemde geçerlidir. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {copilot: {permissions: approve}}` ayarını tanımlayın. Bir ilkenin yalnızca bir insana bıraktığı istekler yine de reddedilir.
- Koddan kullanıldığında `createCopilotAdapter()` yanıtınızı bekler: `status().pendingApprovals` değerini okuyup `approve()` ile yanıtlayın ya da `permissions: "decline"` veya `"approve"` verin.
- Aynı anda birden fazla oturumu destekler; kalıcı oturumları ve oturum sürdürmeyi desteklemez.
- Modeli `model` ile, Copilot'un kimliklerini kullanarak belirtin. Belirtmezseniz Copilot kendi varsayılan modelini kullanır.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/copilot/README.md)
- [Türkçe dizin](../INDEX.md)
