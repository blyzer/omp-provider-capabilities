# @omp-provider-capabilities/junie

JetBrains Junie için meta veriler ve yardımcı fonksiyonlar: kendi anahtarınızla kullanabileceğiniz sağlayıcılar (BYOK) ve Mellum modellerini barındırma yapılandırması. Sohbete model eklemez, çünkü OMPv1 Junie'yi zaten yerleşik olarak içerir. Marketplace'te yer almaz ve `scripts/install.sh` tarafından da kurulmaz.

## Araç

| Araç | İşlev |
|---|---|
| `junie_capabilities` | Junie'nin yeteneklerini (BYOK, Mellum, MCP ve ACP) JSON olarak döndürür |

## Neleri dışa aktarır?

- `getJunieCapabilities()`: araçla aynı veriler. BYOK sağlayıcılarını içerir: Anthropic, OpenAI, Google, xAI, OpenRouter, GitHub Copilot, LiteLLM, Ollama ve LM Studio.
- `MELLUM_MODELS`, `isMellumModel()` ve `getMellumHostingConfig()`: Mellum modelleri ve bunları Ollama veya vLLM ile barındırma komutları; Hugging Face deposu ve gereken VRAM bilgisiyle birlikte.
- `JUNIE_ENV_VARS` ve `getJunieAuthUrl()`: Junie'nin ortam değişkenlerinin adları ve kimlik doğrulama adresleri.
- `JunieAgentSDK`: Junie'nin herkese açık bir sohbet API'si yoktur; bu nedenle `isAvailable()` `false` döndürür ve `run()` durumu açıklayan bir hatayla yanıt verir.

## Kurulum

```sh
omp plugin install @omp-provider-capabilities/junie
```

## Yapılandırma

Paket anahtar gerektirmez. `JUNIE_ENV_VARS` içindeki `JUNIE_API_KEY` veya `JUNIE_MODEL` gibi değişkenleri bu eklenti değil, Junie kullanır.

## Daha fazla bilgi

- [Paketin README dosyası (İngilizce)](../../../../packages/junie/README.md)
- [Türkçe dizin](../INDEX.md)
