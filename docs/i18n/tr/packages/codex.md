# @omp-provider-capabilities/codex

OMPv1'den OpenAI Codex uygulamasını, resmî `@openai/codex-sdk` aracılığıyla harici bir kodlama ajanı olarak kullanın. Bu paket ikinci bir sohbet sağlayıcısı eklemez: çıkarım (inference) için `openai-codex-*`, OMP'de yerleşik olmaya devam eder.

## Araçlar

| Araç | İşlev |
|---|---|
| `codex_spawn` | `task` ile verilen görev için bir Codex oturumu başlatır; `workspacePath` ve `model` isteğe bağlıdır |
| `codex_status` | Durumu denetler; oturum sona erdiğinde yanıtı veya hatayı da içerir |
| `codex_cancel` | Çalışan bir oturumu iptal eder |

Bağdaştırıcı, olayları `thread.runStreamed()` ile akış olarak iletir ve kullanım bilgisini `turn.completed` olaylarından alır.

## Gereksinimler

- `@openai/codex-sdk` (isteğe bağlı peer bağımlılığı).
- Codex CLI veya ChatGPT ile açılmış bir oturum ya da `OPENAI_API_KEY`. Bu değişken tanımlı değilse `CODEX_API_KEY` kullanılır.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/codex
cd ~/.omp/plugins
npm install @openai/codex-sdk
```

SDK'yı `~/.omp/plugins` içine kurun: başka bir dizine kurarsanız plugin onu bulamaz.

## Ayarlar

`codex.enabled` değeri `false` olduğunda paketin araçları kaydedilmez. Paketi kapatmak için `omp plugin config set @omp-provider-capabilities/codex codex.enabled false` komutunu veya plugin ayarları ekranını kullanın ve OMP'yi yeniden başlatın. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {codex: {enabled: false}}` ayarını tanımlayın.

## Sınırlamalar

- `codex_status` durumu, süreyi ve oturum sona erdiğinde ajanın yanıtını `output` alanında veya hatayı `error` alanında döndürür. Çalıştırma yarıda başarısız olursa `output` eksik olabilir.
- OMP araçları, ajanın izin isteklerini yanıtlamanıza olanak vermez. İzinleri Codex'te yapılandırın.
- Codex, dizinin bir Git deposu olup olmadığı denetlenmeden başlatılır; bu yüzden verdiğiniz `workspacePath` değerini dikkatle gözden geçirin.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/codex/README.md)
- [Türkçe dizin](../INDEX.md)
