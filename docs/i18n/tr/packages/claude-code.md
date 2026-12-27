# @omp-provider-capabilities/claude-code

OMPv1'den Claude Code uygulamasını, resmî `@anthropic-ai/claude-agent-sdk` aracılığıyla harici bir kodlama ajanı olarak kullanın.

## Araçlar

| Araç | İşlev |
|---|---|
| `claude_code_spawn` | `task` ile verilen görev için bir Claude Code oturumu başlatır; `workspacePath` ve `model` isteğe bağlıdır |
| `claude_code_status` | Durumu denetler; oturum sona erdiğinde yanıtı veya hatayı da içerir |
| `claude_code_cancel` | Çalışan bir oturumu iptal eder |

Paket, kendi kodunuzdan kullanabilmeniz için `ClaudeCodeAdapter` ve `createClaudeCodeAdapter` öğelerini dışa aktarır.

## Gereksinimler

- `@anthropic-ai/claude-agent-sdk` (isteğe bağlı peer bağımlılığı).
- Kurulu Claude Code CLI'ı.
- Tanımlı `ANTHROPIC_API_KEY`. CLI'da oturum açmış olsanız bile zorunludur: tanımlı değilse `claude_code_spawn` hata döndürür.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/claude-code
cd ~/.omp/plugins
npm install @anthropic-ai/claude-agent-sdk
```

SDK'yı `~/.omp/plugins` içine kurun: başka bir dizine kurarsanız plugin onu bulamaz.

## Ayarlar

`claudeCode.enabled` değeri `false` olduğunda paketin araçları kaydedilmez. `claudeCode.model`, `claude_code_spawn` aracına `model` verilmediğinde kullanılan modeldir. Paketi kapatmak için `omp plugin config set @omp-provider-capabilities/claude-code claudeCode.enabled false` komutunu veya plugin ayarları ekranını kullanın ve OMP'yi yeniden başlatın. `scripts/install.sh` ile kurduysanız bunun yerine `~/.omp/agent/config.yml` dosyasında `ompProviderCapabilities: {claude-code: {enabled: false}}` ayarını tanımlayın.

## Sınırlamalar

- `claude_code_status` durumu, süreyi ve oturum sona erdiğinde ajanın yanıtını `output` alanında veya hatayı `error` alanında döndürür. Çalıştırma yarıda başarısız olursa `output` eksik olabilir.
- Oturumlar `acceptEdits` izin modunu kullanır: **Claude Code, çalışma alanındaki dosyaları onay istemeden düzenler**. `.git/hooks` içindekiler gibi korunan dosyalar bunun dışındadır. İzin gerektiren diğer her şey, kimse yanıtlayamayacağı için reddedilir; `npm test` gibi çoğu kabuk komutu da buna dahildir. `claude_code_status` reddedilenleri `declinedPermissions` alanında gösterir. Ajan o adım olmadan devam eder, bu yüzden eksik bir adım olsa bile oturum `completed` olarak bitebilir. Bir komuta tüm projelerinizde izin vermek için `~/.claude/settings.json` dosyasına bir kural ekleyin, örneğin `{"permissions": {"allow": ["Bash(npm test:*)"]}}`. Bu kural, `npm test -- $(date)` gibi komut ikamesi içeren bir komutu kapsamaz; bunun için komutun tam halini içeren bir kural gerekir: `Bash(npm test -- $(date))`. Her oturum en fazla 50 tur sürer.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/claude-code/README.md)
- [Türkçe dizin](../INDEX.md)
