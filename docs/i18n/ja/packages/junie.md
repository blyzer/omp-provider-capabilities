# @omp-provider-capabilities/junie

JetBrains Junie のメタデータとユーティリティです。自分のキーを使えるプロバイダー（BYOK）の情報と、Mellum モデルをホストするための設定を提供します。Junie は OMPv1 がすでにネイティブで備えているため、チャットにモデルは追加しません。マーケットプレイスには掲載されておらず、`scripts/install.sh` でもインストールされません。

## ツール

| ツール | 機能 |
|---|---|
| `junie_capabilities` | Junie の機能（BYOK、Mellum、MCP、ACP）を JSON で返します |

## エクスポートする内容

- `getJunieCapabilities()`: ツールと同じデータを返します。BYOK プロバイダーとして Anthropic、OpenAI、Google、xAI、OpenRouter、GitHub Copilot、LiteLLM、Ollama、LM Studio を含みます。
- `MELLUM_MODELS`、`isMellumModel()`、`getMellumHostingConfig()`: Mellum モデルと、Ollama または vLLM でホストするためのコマンドです。Hugging Face のリポジトリと必要な VRAM の情報も含みます。
- `JUNIE_ENV_VARS`、`getJunieAuthUrl()`: Junie の環境変数名と、認証用の URL です。
- `JunieAgentSDK`: Junie には公開のチャット API がないため、`isAvailable()` は `false` を返し、`run()` はその旨を説明するエラーを返します。

## インストール

```sh
omp plugin install @omp-provider-capabilities/junie
```

## 設定

このパッケージにキーは必要ありません。`JUNIE_API_KEY` や `JUNIE_MODEL` など、`JUNIE_ENV_VARS` の変数を使うのは Junie であり、この拡張機能ではありません。

## 関連情報

- [パッケージの README（英語）](../../../../packages/junie/README.md)
- [日本語の目次](../INDEX.md)
