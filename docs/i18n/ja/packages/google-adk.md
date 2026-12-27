# @omp-provider-capabilities/google-adk

Google 公式の Agent Development Kit（`@google/adk`）を使い、OMPv1 からバックグラウンドで Gemini モデルに問い合わせます。OMPv1 がネイティブで対応している Google Antigravity とは別のものです。

## ツール

| ツール | 機能 |
|---|---|
| `google_adk_spawn` | `task` に指定したタスクでセッションを開始します。必要に応じて、`model` に Gemini のモデル ID を指定できます |
| `google_adk_status` | 状態を確認します。セッションが終了していれば、回答またはエラーも返します |
| `google_adk_cancel` | 実行中のセッションをキャンセルします |

複数のセッションを同時に実行し、それぞれ個別にキャンセルできます。

## インストール

```sh
omp plugin install @omp-provider-capabilities/google-adk
```

このコマンドで `@google/adk` も一緒にインストールされます。ほかの拡張機能の影響を受けないように、別のプロセスで実行されます。

## 設定

環境変数 `GOOGLE_GENAI_API_KEY`、`GOOGLE_API_KEY`、`GEMINI_API_KEY` のいずれかを設定してください。

`googleAdk.enabled` を `false` にすると、このパッケージのツールは登録されません。無効にするには、`omp plugin config set @omp-provider-capabilities/google-adk googleAdk.enabled false` を実行するか、プラグインの設定画面で変更し、OMP を再起動します。`scripts/install.sh` でインストールした場合は、代わりに `~/.omp/agent/config.yml` で `ompProviderCapabilities: {google-adk: {enabled: false}}` を設定してください。

## 制限事項

- **テキストのみ**: エージェントにはツールがありません。ファイルの読み取り、コードの変更、コマンドの実行はできません。
- モデルに渡されるのは `task` のテキストだけです。必要なコンテキストは、すべて `task` に含めてください。

## 関連情報

- [パッケージの README（英語）](../../../../packages/google-adk/README.md)
- [日本語の目次](../INDEX.md)
