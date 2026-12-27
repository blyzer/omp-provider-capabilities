# OMP Provider Capabilities

OMPv1 için **OMP Harici Ajanları**: üreticilerin resmî SDK'larına veya ACP'lerine dayanan harness'ler, sağlayıcıların **toplu iş** (batch) API'leri ve üreticilerin **sunucu araçları** (Anthropic Advisor Tool; OpenAI, xAI ve Mistral'ın barındırılan araçları vb.). OMPv1'in yerleşik olarak sunduğu Watchdog Advisor, web_search, kimlik doğrulama, katalog, Antigravity ve sohbet prompt önbelleği tercih edilir. Bu karar **her sağlayıcı için ayrı ayrı** verilir ve [`docs/research/provider-capabilities/19-native-first-cutover.md`](../../research/provider-capabilities/19-native-first-cutover.md) belgesinde açıklanır.

**Depoda 31 paket** · **öne çıkarılan, kurulabilir 20 eklenti** · **core + harness kütüphaneleri** · **`bun test` ile testler**

## Paketler

### Temel altyapı

| Paket | Açıklama |
|---|---|
| [`@omp-provider-capabilities/core`](packages/core.md) | Ortak altyapı: toplu iş durum makinesi, kalıcı depolama, uygunluk değerlendirmesi, yetenek kaydı, resmî MCP SDK'sı ve ayarların otomatik keşfi |
| [`@omp-provider-capabilities/harness`](packages/harness.md) | Ortak harness altyapısı: sürücü sözleşmesi, tipler, oturum yönetimi, ACP protokol istemcisi ve JSON-RPC taşıma katmanı |

### Sağlayıcı paketleri (17)

| Paket | Açıklama |
|---|---|
| [`@omp-provider-capabilities/anthropic`](packages/anthropic.md) | Anthropic: toplu işler, Advisor Tool / Tool Search / Programmatic Tools (doğrudan HTTP) ve Agent SDK sarmalayıcısı |
| [`@omp-provider-capabilities/openai`](packages/openai.md) | OpenAI: toplu iş API'si, sunucu tarafı araçlar ve Agent SDK sarmalayıcısı |
| [`@omp-provider-capabilities/xai`](packages/xai.md) | xAI: toplu iş API'si, ajan tabanlı araçlar ve Agent SDK sarmalayıcısı |
| [`@omp-provider-capabilities/openrouter`](packages/openrouter.md) | OpenRouter: toplu iş API'si, sunucu araçları ve Agent SDK sarmalayıcısı |
| [`@omp-provider-capabilities/qwen`](packages/qwen.md) | Qwen/Alibaba: toplu iş API'si (OpenAI uyumlu) ve Agent SDK sarmalayıcısı |
| [`@omp-provider-capabilities/together`](packages/together.md) | Together AI: toplu iş API'si (OpenAI uyumlu) ve Agent SDK sarmalayıcısı |
| [`@omp-provider-capabilities/mistral`](packages/mistral.md) | Mistral: toplu iş API'si, Agents API ve Agent SDK sarmalayıcısı |
| [`@omp-provider-capabilities/cloudflare`](packages/cloudflare.md) | Cloudflare Workers AI: asenkron toplu işler (kuyruk tabanlı) ve Agent SDK sarmalayıcısı |
| [`@omp-provider-capabilities/anonymous-providers`](packages/anonymous-providers.md) | Hesap gerektirmeyen ücretsiz modeller (Kilo'nun ücretsiz modelleri, AI Horde). Her biri, siz açana kadar kapalıdır |
| [`google`](packages/google.md) … [`junie`](packages/junie.md) | **Öne çıkarılmıyor**: OMPv1 bunları zaten kataloğunda sunar ve yanıtlarını akış (streaming) olarak iletir; [cutover belgesine](../../research/provider-capabilities/19-native-first-cutover.md) bakın |

### Harness bağdaştırıcıları (12)

Her harness bağdaştırıcısı ayrı ayrı kurulabilir ve OMP araçlarını otomatik olarak kaydeder. Yalnızca ihtiyacınız olanları kurun.

Öne çıkarılan her harness paketi üç OMP aracı kaydeder:
- **`*_spawn`**: Yeni bir oturum başlatır
- **`*_status`**: Oturumun durumunu denetler ve iş bittiğinde ajanın yanıtını getirir
- **`*_cancel`**: Çalışan bir oturumu iptal eder

| Paket | SDK/Protokol | OMP araçları |
|---|---|---|
| [`@omp-provider-capabilities/claude-code`](packages/claude-code.md) | `@anthropic-ai/claude-agent-sdk` | `claude_code_spawn`, `claude_code_status`, `claude_code_cancel` |
| [`@omp-provider-capabilities/codex`](packages/codex.md) | `@openai/codex-sdk` | `codex_spawn`, `codex_status`, `codex_cancel` |
| [`@omp-provider-capabilities/google-adk`](packages/google-adk.md) | `@google/adk` | `google_adk_spawn`, `google_adk_status`, `google_adk_cancel` |
| [`@omp-provider-capabilities/copilot`](packages/copilot.md) | `@microsoft/copilot-sdk` | `copilot_spawn`, `copilot_status`, `copilot_cancel` |
| [`@omp-provider-capabilities/muse-code-harness`](packages/muse-code-harness.md) | `@muse-code/sdk` (MSP) | `muse_code_spawn`, `muse_code_status`, `muse_code_cancel` |
| [`@omp-provider-capabilities/opencode-harness`](packages/opencode-harness.md) | `@opencode/sdk` | `opencode_spawn`, `opencode_status`, `opencode_cancel` |
| [`@omp-provider-capabilities/grok-build`](packages/grok-build.md) | Ortak ACP istemcisi | `grok_build_spawn`, `grok_build_status`, `grok_build_cancel` |
| [`@omp-provider-capabilities/dsh`](packages/dsh.md) | Ortak ACP istemcisi | `dsh_spawn`, `dsh_status`, `dsh_cancel` |
| [`@omp-provider-capabilities/kimi-code`](packages/kimi-code.md) | Ortak ACP istemcisi | `kimi_code_spawn`, `kimi_code_status`, `kimi_code_cancel` |
| [`@omp-provider-capabilities/kiro-harness`](packages/kiro-harness.md) | Ortak ACP istemcisi | `kiro_spawn`, `kiro_status`, `kiro_cancel` |
| [`@omp-provider-capabilities/kilo-code`](packages/kilo-code.md) | Ortak ACP istemcisi | `kilo_code_spawn`, `kilo_code_status`, `kilo_code_cancel` |
| [`@omp-provider-capabilities/mistral-vibe`](packages/mistral-vibe.md) | `vibe-acp` (Mistral Vibe) | `mistral_vibe_spawn`, `mistral_vibe_status`, `mistral_vibe_cancel` |

Antigravity için burada bir paket yoktur, çünkü OMPv1 onu yerleşik olarak destekler.

## OMPv1'e kurulum

Her paket bağımsız bir OMPv1 eklentisidir. Yalnızca ihtiyacınız olanları kurun:

```bash
# Bir sağlayıcı paketi kurun (toplu iş API'leri + sunucu tarafı araçlar)
omp plugin install @omp-provider-capabilities/anthropic

# Bir harness bağdaştırıcısı kurun (bağımsız paket)
omp plugin install @omp-provider-capabilities/claude-code

# GitHub'daki marketplace kataloğundan kurun
omp plugin marketplace add blyzer/omp-provider-capabilities
omp plugin install anthropic@omp-provider-capabilities

# Yerel bir kopyayı bağlayın
omp plugin link /path/to/omp-provider-capabilities/packages/anthropic

# Ya da yerel geliştirme için kurulabilir tüm paketlere symlink oluşturun
bash scripts/install.sh user

# Kaynak koddan yükleyin (tek çalıştırma için)
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

`core` ve `harness` birer **kütüphanedir** (eklenti factory fonksiyonları yoktur). Sağlayıcı veya bağdaştırıcı paketlerini kurun; bu paketler söz konusu kütüphanelere bağımlıdır.

### OMPv1 eklentiyi nasıl algılar?

OMPv1, eklenti dizinlerinde şunları arar:
1. `omp.extensions` manifestini içeren `package.json` → bildirilen girdileri kullanır
2. `index.ts` veya `index.js` → giriş noktası olarak yükler

`packages/` altındaki her paket, OMP'nin ayrı ayrı yüklediği bağımsız bir eklentidir.

### Kurulumu doğrulama

Kurulumdan sonra eklentinin yüklendiğini doğrulayın:

```
/extensions
```

`omp-provider-capabilities` paketlerine ait girdileri görmeniz gerekir.

## Sistem gereksinimleri

- **OMPv1**: Eklenti, OMPv1'in eklenti çalışma ortamında çalışır
- **Node.js 20+** veya **Bun**: Geliştirme ve derleme için
- **TypeScript 5.6+**: Tip denetimi için

## Temel özellikler

### Toplu iş yürütme

Sağlayıcıların toplu iş API'lerine istek gönderin, durumlarını sorgulayın ve sonuçları toplayın (%50'ye varan maliyet düşüşü):

| Sağlayıcı | Paket | İndirim | Protokol |
|---|---|---|---|
| Anthropic | `anthropic` | %50 | Message Batches API |
| OpenAI | `openai` | %50 | Batch API |
| xAI | `xai` | %20 | JSONL dosyası, xAI toplu iş API'si |
| OpenRouter | `openrouter` | Genellikle %50 | Satır içi istekler, OpenRouter toplu iş API'si |
| Qwen | `qwen` | %50 | OpenAI uyumlu toplu iş |
| Together AI | `together` | Sohbet modellerinde yok | JSONL dosyası, Together toplu iş API'si |
| Mistral | `mistral` | %50 | JSONL dosyası, toplu iş API'si |
| Cloudflare | `cloudflare` | Geçerli değil | Kuyruk tabanlı, asenkron |

Her paket iki araç kaydeder:

- `<provider>_batch_submit` istekleri gönderir ve bir iş kimliği döndürür. Anthropic ve xAI dışındaki tüm sağlayıcılar, toplu iş başına tek bir model çalıştırır.
- `<provider>_batch_job` bir `action` alır: `list`, `status`, `results` veya `cancel`. İptal edilen ve süresi dolan toplu işlerde, sağlayıcı döndürüyorsa kısmi sonuçlar korunur; OpenRouter ise iptal edilen bir toplu iş için, işi OpenAI çalıştırmadıysa hiçbir sonuç döndürmez.

İşler, prompt'lar ve sonuçlar da dahil olmak üzere, çalışma dizinindeki `.batch-store.json` dosyasına kaydedilir. Bu dosyayı sürüm denetimine eklemeyin.

Tüm toplu iş istemcileri `core` paketindeki aynı durum makinesini, kalıcı JSON depolamasını ve uygunluk değerlendiricisini kullanır.

### Üretici SDK'sı / ACP harness'leri

Harness bağdaştırıcıları **üreticilerin resmî SDK'larını veya ACP CLI'larını** sarmalar. OMPv1'in sohbet sağlayıcılarının yerini almazlar.

| Üretici | Resmî arayüz | Harness paketi |
|---|---|---|
| Anthropic | `@anthropic-ai/claude-agent-sdk` | `@omp-provider-capabilities/claude-code` |
| OpenAI Codex | `@openai/codex-sdk` | `@omp-provider-capabilities/codex` |
| Google ADK | `@google/adk` | `@omp-provider-capabilities/google-adk` |
| Microsoft | `@microsoft/copilot-sdk` | `@omp-provider-capabilities/copilot` |
| Meta Muse | `@muse-code/sdk` | `@omp-provider-capabilities/muse-code-harness` |
| OpenCode | `@opencode/sdk` | `@omp-provider-capabilities/opencode-harness` |
| xAI / DeepSeek / Kimi / Kiro / Kilo / Mistral Vibe | Üreticinin ACP CLI'ı | `grok-build`, `dsh`, `kimi-code`, `kiro-harness`, `kilo-code`, `mistral-vibe` |
| Google Antigravity | **OMPv1'de yerleşik** (bu depoda değil) | — |

SDK'lar, geçerli olduğu paketlerde isteğe bağlı peer bağımlılıklarıdır.

### ACP protokol bağdaştırıcıları

`harness` paketi ortak bir ACP (Agent Client Protocol) istemcisi sağlar. ACP tabanlı her harness ayrı bir pakettir:

| Harness paketi | Komut | Protokol |
|---|---|---|
| `@omp-provider-capabilities/grok-build` | `grok agent stdio` | ACP (stdio) |
| `@omp-provider-capabilities/dsh` | `dsh acp` | ACP (stdio) |
| `@omp-provider-capabilities/kimi-code` | `kimi acp` | ACP (stdio) |
| `@omp-provider-capabilities/kiro-harness` | `kiro-cli acp` | ACP (stdio) |
| `@omp-provider-capabilities/kilo-code` | `kilo acp` | ACP (stdio) |
| `@omp-provider-capabilities/mistral-vibe` | `vibe-acp` | ACP (stdio) |

ACP etkin bir stdio bağlantısı gerektirir: OMP'den bağımsız çalıştırma için değil, IDE ve araç entegrasyonu için tasarlanmıştır. Headless mod alternatifleri için [`harness` sayfasına](packages/harness.md) bakın.

### Resmî MCP SDK'sı

`core` paketi, stdio, SSE ve HTTP taşıma katmanlarıyla ve Zod tip güvenliğiyle birlikte resmî `@modelcontextprotocol/sdk` paketini (v1.32.2) kullanır.

### Ayarların otomatik keşfi

Paketlerin çoğu `package.json` dosyasında `omp.settings` bildirir. OMPv1'in plugin ayarları arayüzü (⌘,) bu ayarları otomatik olarak gösterir. core içindeki `settings-registry.ts`, slash komutları ve paketler arası yapılandırma için ayarlara koddan erişim sağlar. `*.enabled` değerini `false` yapmak, ilgili araçları OMP'nin bir sonraki başlatılışında kaldırır. Öncelik sırası şöyledir: `OMP_PROVIDER_CAPABILITIES_<PAKET>_<AYAR>` ortam değişkenleri, projenin `.omp/plugin-overrides.json` dosyası, OMP'nin plugin ayarları ve `config.yml` içindeki `ompProviderCapabilities.<paket>`. Doğrudan `ompProviderCapabilities` altındaki `batch.enabled` ve `harness.enabled`, o türdeki tüm paketleri kapatır. `anonymous.<name>.enabled` bu arayüzde yer almaz; onu `config.yml` içinde veya bir ortam değişkeniyle ayarlayın.

### Kendi kodunuz için ajan döngüleri

Sağlayıcı paketleri, araç çağrıları yapan çok turlu bir döngü çalıştıran `DeepSeekAgentSDK` gibi sınıflar dışa aktarır. Araç çağrıları, sonuçlar ve akıl yürütme içeriği sağlayıcıya kendi biçiminde geri gönderilir; `result.history` bir sonraki çalıştırmaya, başka bir sağlayıcıyla bile, aktarılabilir. Kiro, Junie ve Devin'in herkese açık bir sohbet API'si yoktur; bu nedenle sınıfları kullanılamadıklarını bildirir.

## Sağlayıcı kapsamı

| Sağlayıcı | Sağlayıcı paketi | Toplu iş | Sunucu araçları | Agent SDK | Harness paketi |
|---|---|---|---|---|---|
| Anthropic | `anthropic` | ✓ | Advisor Tool, Tool Search, Programmatic Tools (Watchdog = OMP'de yerleşik) | harness | `claude-code` |
| OpenAI | `openai` | ✓ | Code Interpreter / File Search | harness | `codex` |
| xAI | `xai` | ✓ | Ajan tabanlı (arama hariç) | harness | `grok-build` |
| OpenRouter | `openrouter` | ✓ | toplu iş odaklı | — | — |
| Qwen | `qwen` | ✓ | — | — | — |
| Together AI | `together` | ✓ | — | — | — |
| Mistral | `mistral` | ✓ | Agents API | — | — |
| Cloudflare | `cloudflare` | ✓ asenkron | — | — | — |
| Microsoft | — | — | — | harness | `copilot` |
| Meta Muse | — | — | — | harness | `muse-code-harness` |
| OpenCode | — | — | — | harness | `opencode-harness` |
| DeepSeek DSH | — | — | — | ACP | `dsh` |
| Kimi Code | — | — | — | ACP | `kimi-code` |
| Kiro | — | — | — | ACP | `kiro-harness` |
| Kilo Code | — | — | — | ACP | `kilo-code` |
| Mistral Vibe | — | — | — | ACP (`vibe-acp`) | `mistral-vibe` |
| Google ADK | — | — | — | harness | `google-adk` |
| Google Antigravity | — | — | — | **OMP'de yerleşik** | — |

## Testler

```bash
bun install
bun test
```

Testler gerçek API kimlik bilgileri olmadan çalışır (`bun test`).

| Test dosyası | Kapsam |
|---|---|
| `packages/core/tests/*.test.ts` | Toplu iş durum makinesi, kalıcı depolama, uygunluk değerlendirmesi, yetenekler |
| `packages/harness/tests/harness.test.ts` | Sürücü sözleşmesi, tipler, oturum yöneticisi |
| `packages/harness/tests/protocol/acp.test.ts` | ACP protokol istemcisi, JSON-RPC taşıma katmanı |
| `packages/claude-code/tests/*.test.ts` | Claude Code harness bağdaştırıcısı |
| `packages/codex/tests/*.test.ts` | Codex harness'i (`@openai/codex-sdk`) |
| `packages/google-adk/tests/*.test.ts` | Google ADK harness'i |
| `tests/agent-loops.test.ts` | Doğrudan HTTP kullanan ajanların geri gönderdiği araç çağrıları ve sonuçlar |
| `tests/anonymous-providers*.test.ts` | Hesap gerektirmeyen, isteğe bağlı olarak açılan sağlayıcılar |
| `packages/muse-code-harness/tests/*.test.ts` | Muse Code harness bağdaştırıcısı |
| `packages/grok-build/tests/*.test.ts` | Grok Build ACP bağdaştırıcısı |
| `packages/copilot/tests/*.test.ts` | Copilot harness bağdaştırıcısı |

## Belgeler

- [Yetenek matrisi](../../research/provider-capabilities/CAPABILITY_MATRIX.md): Sağlayıcı yeteneklerinin tam analizi (İngilizce)
- [Modüler mimari](../../research/provider-capabilities/MODULAR_ARCHITECTURE.md): Paketlerin yapısı ve tasarımı (İngilizce)
- [Kurulum kılavuzu](INSTALLATION.md): Ayrıntılı kurulum talimatları
- [Çevrilmiş belgeler (i18n)](../README.md): İspanyolca (es, es-do), Portekizce (pt, pt-br), Çince (zh), Japonca (ja), Korece (ko), Almanca (de) ve Türkçe (tr). Paketler [mesajlarını da kendi dilinizde gösterebilir](INSTALLATION.md#dil). Diliniz listede yok mu? [Talep edin](https://github.com/blyzer/omp-provider-capabilities/issues/new?template=language_request.yml)

## Katkıda bulunma

[CONTRIBUTING.md](../../../CONTRIBUTING.md) dosyasına bakın (İngilizce). Güvenlik sorunlarını issue açarak değil, [gizli olarak](../../../SECURITY.md) bildirin.

## Lisans

[MIT](../../../LICENSE)
