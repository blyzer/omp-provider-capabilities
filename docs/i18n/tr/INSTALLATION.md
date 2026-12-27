# Kurulum kılavuzu

Bu eklentiyi, ihtiyacınıza göre **4 farklı yolla** kurabilirsiniz.

## Hızlı başlangıç

Deponun yerel bir kopyasından başlamanın en hızlı yolu:

```bash
cd /path/to/omp-provider-capabilities
bash scripts/install.sh user
```

Bu komut, **öne çıkarılan 20 eklenti paketi** (toplu iş sağlayıcıları + üretici harness'leri) için OMPv1'in otomatik olarak algıladığı `~/.omp/agent/extensions/` dizininde symlink'ler oluşturur.

`core` ve `harness` birer **kütüphanedir**. Betik, yalnızca koddan içe aktarılan paketleri (`google`, `deepseek`, `kimi`, …) atlar, çünkü OMPv1 bu sağlayıcıları zaten kapsar; adıyla kurulan `anonymous-providers` paketini de atlar. Antigravity için burada bir paket yoktur, çünkü OMPv1 onu yerleşik olarak destekler.

---

## Yöntem 1: OMP marketplace

Depo, `.omp-plugin/marketplace.json` konumunda bir OMP marketplace kataloğu içerir:

```bash
# Bu depoyu marketplace olarak ekleyin
omp plugin marketplace add blyzer/omp-provider-capabilities

# Mevcut plugin'lere göz atın
omp plugin discover omp-provider-capabilities

# Bir sağlayıcı veya harness bağdaştırıcısı kurun
omp plugin install anthropic@omp-provider-capabilities
omp plugin install claude-code@omp-provider-capabilities
```

### Marketplace'teki plugin'ler

Yalnızca öne çıkarılan plugin'ler yer alır (toplu iş sağlayıcıları + `mistral-vibe` dahil üretici harness'leri). Yalnızca koddan içe aktarılan paketler ve `anonymous-providers` npm'de bulunur, ancak bu katalogda yer almaz.

| Plugin | Açıklama |
|---|---|
| `anthropic@…` … `cloudflare@…` | Toplu iş veya kendine özgü barındırılan araç sunan sağlayıcılar |
| `claude-code@…` `codex@…` `copilot@…` `google-adk@…` `muse-code-harness@…` `opencode-harness@…` | Resmî SDK kullanan harness bağdaştırıcıları |
| `grok-build@…` `dsh@…` `kimi-code@…` `kiro-harness@…` `kilo-code@…` `mistral-vibe@…` | ACP harness bağdaştırıcıları |

---

## Yöntem 2: npm + omppackages.com (herkese açık dağıtım için önerilir)

Her paket npm'de yayımlanır. Paketler npm'e girdikten sonra yaklaşık 30 dakika içinde OMP'nin resmî plugin kataloğu olan [omppackages.com](https://omppackages.com) sitesinde otomatik olarak görünür. Katalog, npm'de `omp-package`, `omp-plugin`, `omp-extension` veya `oh-my-pi` anahtar kelimelerini taşıyan paketleri okur.

### npm'de yayımlama

```bash
# Deneme çalıştırması: nelerin yayımlanacağını gösterir
bash scripts/publish.sh

# Tüm paketleri yayımlayın
bash scripts/publish.sh publish

# Yalnızca bir paketi yayımlayın
bash scripts/publish.sh publish anthropic
```

`NPM_TOKEN` tanımlıysa CI da `main` dalına yapılan her push'ta yayımlar (`.github/workflows/publish.yml`). Pull request'lerde aynı iş akışı, token olmadan deneme çalıştırması olarak çalışır.

### omppackages.com paketinizi nasıl bulur?

Site, OMP ile ilgili anahtar kelimeler taşıyan paketler için npm'i 30 dakikada bir tarar. Bu depodaki eklenti paketleri gerekli anahtar kelimeleri içerir; bu yüzden yayımlandıktan sonra otomatik olarak görünürler.

omppackages.com'daki paket durumları:
- **Built for omp**: Pakette bir OMP anahtar kelimesi var
- **Works on omp**: En az bir kullanıcı çalıştığını bildirmiş
- **Broken on omp**: Bozuk olduğunu bildiren kullanıcılar, çalıştığını bildirenlerden fazla
- **Tested by omp packages**: Paket, kataloğun otomatik testinden geçmiş

### npm'den veya omppackages.com'dan kurulum

```bash
# OMP'nin plugin yöneticisiyle kurun (npm'den indirir)
omp plugin install @omp-provider-capabilities/anthropic
omp plugin install @omp-provider-capabilities/claude-code

# Ya da npm ile OMP'nin plugin dizinine kurun
cd ~/.omp/plugins
npm install @omp-provider-capabilities/anthropic @omp-provider-capabilities/claude-code
```

Her **eklenti** paketindeki `omp.extensions` manifesti, OMPv1'e hangi TypeScript dosyalarını yükleyeceğini bildirir. Derleme adımı gerekmez: OMPv1, `.ts` dosyalarını Bun aracılığıyla doğrudan yükler.

---

## Yöntem 3: Doğrudan symlink (geliştirme ve yerel kullanım)

```bash
# Tüm eklenti paketlerini kullanıcı dizinine kurun
bash scripts/install.sh user

# Tümünü proje dizinine kurun
bash scripts/install.sh project

# Yalnızca bir paket kurun
bash scripts/install.sh anthropic user
bash scripts/install.sh claude-code user
```

### Betik ne yapar?

1. `~/.omp/agent/extensions/@omp-provider-capabilities-anthropic` → `packages/anthropic/` symlink'ini oluşturur
2. `~/.omp/agent/extensions/@omp-provider-capabilities-claude-code` → `packages/claude-code/` symlink'ini oluşturur
3. Aynısını her **eklenti** paketi için yapar (`core` / `harness` hariç)

OMPv1 bu dizinleri bulur, `package.json` dosyalarındaki `omp.extensions` alanını okur ve TypeScript eklenti dosyalarını doğrudan yükler.

### Kurulumu doğrulama

```bash
# OMP'yi başlatın ve yüklenen eklentileri denetleyin
omp /extensions

# Ya da dizini denetleyin
ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-*
```

---

## Yöntem 4: Kaynak koddan tek seferlik yükleme

```bash
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
omp -e /path/to/omp-provider-capabilities/packages/claude-code/src/index.ts
```

---

## OMPv1 eklentileri nasıl yükler?

OMPv1 eklentileri **4 yoldan** bulur:

| Öncelik | Kaynak | Örnek |
|---|---|---|
| 1 | Otomatik algılanan (kullanıcı) | `~/.omp/agent/extensions/` |
| 2 | Otomatik algılanan (proje) | `<cwd>/.omp/extensions/` |
| 3 | Kurulu plugin'ler | `~/.omp/plugins/node_modules/` |
| 4 | Açıkça verilen CLI seçeneği | `omp -e /path/to/extension.ts` |

OMPv1, bulduğu her dizin için:
1. `package.json` → `omp.extensions` dizisini okur (eski paketlerde `pi.extensions`)
2. Her girdiyi Bun aracılığıyla bir TypeScript modülü olarak yükler
3. Dışa aktarılan factory fonksiyonunu `ExtensionAPI` ile çağırır

**Derleme gerekmez**: Bun, TypeScript'i çalışma zamanında yerleşik olarak işler.

---

## Sistem gereksinimleri

### Zorunlu
- **OMPv1**: Kurulu ve çalışır durumda (`omp --version`)
- **Node.js 20+** veya **Bun**: TypeScript çalıştırmak için

### İsteğe bağlı (harness bağdaştırıcıları için)
- **Harness CLI'ları / SDK'ları**: Harness'lerin kendi yürütülebilir dosyaları veya peer SDK'ları (Claude Code, Codex, `dsh`, `grok` vb.)

### Harness'e özgü gereksinimler

| Harness paketi | Gereken |
|---|---|
| `claude-code` | `@anthropic-ai/claude-agent-sdk` / Claude Code |
| `codex` | `@openai/codex-sdk` |
| `google-adk` | `GOOGLE_GENAI_API_KEY` (`@google/adk` paketle birlikte kurulur) |
| `copilot` | `@microsoft/copilot-sdk` |
| `muse-code-harness` | `@muse-code/sdk` (+ `muse` CLI'ı) |
| `opencode-harness` | `@opencode/sdk` |
| `grok-build` | `grok` CLI'ı (ACP stdio) |
| `dsh` | `dsh` CLI'ı (ACP stdio) |
| `kimi-code` | `kimi` CLI'ı (ACP stdio) |
| `kiro-harness` | `kiro-cli` (ACP stdio) |
| `kilo-code` | `kilo` CLI'ı (ACP stdio) |
| `mistral-vibe` | `vibe-acp` (Mistral Vibe ACP) |

Üretici SDK'larını plugin'lerin yanına kurun: önce `cd ~/.omp/plugins`, ardından `npm install` çalıştırın. `claude-code` ayrıca `ANTHROPIC_API_KEY` gerektirir; CLI'da oturum açmış olmanız yeterli değildir.

---

## Yapılandırma

### Kullanıcı düzeyinde yapılandırma

```yaml
# ~/.omp/agent/config.yml
extensions:
  - ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic
  - ~/.omp/agent/extensions/@omp-provider-capabilities-claude-code
```

### Proje düzeyinde yapılandırma

```yaml
# .omp/config.yml
extensions:
  - ./extensions/@omp-provider-capabilities-anthropic
```

### CLI seçeneği

```bash
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

### Dil

Paketler araç adlarını, kısa durum mesajlarını ve bildirimleri kendi dilinizde gösterebilir. Varsayılan dil İngilizcedir. Değişiklikten sonra OMP'yi yeniden başlatın:

```yaml
# ~/.omp/agent/config.yml
ompProviderCapabilities:
  ui:
    language: tr
```

`language` şu değerleri alabilir: `es`, `pt`, `pt-br`, `zh`, `ja`, `ko`, `de` veya `tr`. `auto`, terminalinizin dilini (`LC_ALL`, `LC_MESSAGES` veya `LANG`) kullanır. `OMP_PROVIDER_CAPABILITIES_UI_LANGUAGE` ortam değişkeni de aynı işi görür. OMP'nin kendi ekranları, ayar açıklamaları, modele verilen talimatlar, toplu iş sonuçları ve sağlayıcılardan gelen hatalar İngilizce kalır.

Diliniz listede yok mu? [Talep edin](https://github.com/blyzer/omp-provider-capabilities/issues/new?template=language_request.yml).

---

## Sorun giderme

### Eklenti yüklenmiyor

1. OMP'nin eklentiyi bulabildiğini denetleyin:
   ```bash
   omp /extensions
   ```
2. Symlink'in veya yolun doğru olduğunu doğrulayın:
   ```bash
   ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic/
   ```
3. `omp.extensions` manifestini denetleyin:
   ```bash
   cat ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic/package.json | grep -A2 extensions
   ```
4. Modülün `export default function (pi) { … }` dışa aktarımını içerdiğini doğrulayın. `core` ve `harness` kütüphaneleri bunu bilerek yapmaz.

### TypeScript hataları

OMPv1, `.ts` dosyalarını Bun aracılığıyla doğrudan yükler. TypeScript hataları görüyorsanız şunlardan emin olun:
- OMP kurulumunuz `@oh-my-pi/pi-coding-agent` peer bağımlılığını karşılıyor
- Eklenti dosyası varsayılan olarak bir fonksiyon dışa aktarıyor

### Harness bulunamıyor

Harness bağdaştırıcısı, CLI'ın yürütülebilir dosyasını PATH üzerinde (ACP bağdaştırıcıları) veya isteğe bağlı peer SDK'yı arar. Bulunduklarından emin olun:
```bash
which claude  # Claude Code için
which codex   # Codex için
which dsh     # DSH için
```

---

## Kaldırma

### Marketplace plugin'leri
```bash
omp plugin uninstall anthropic@omp-provider-capabilities
omp plugin uninstall claude-code@omp-provider-capabilities
```

### npm paketleri
```bash
cd ~/.omp/plugins
npm uninstall @omp-provider-capabilities/anthropic @omp-provider-capabilities/claude-code
```

### Symlink ile kurulan eklentiler
```bash
rm -rf ~/.omp/agent/extensions/@omp-provider-capabilities-*
```
