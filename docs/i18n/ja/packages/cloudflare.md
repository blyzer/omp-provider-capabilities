# @omp-provider-capabilities/cloudflare

Cloudflare Workers AI のキュー方式の非同期バッチを、OMPv1 から使えるようにします。

## ツール

| ツール | 機能 |
|---|---|
| `cloudflare_batch_submit` | バッチを送信し、ジョブ ID を返します。1 つのバッチで使えるモデルは 1 つです |
| `cloudflare_batch_job` | `action` に応じて動作します: `list`、`status`、`results` |

このパッケージは、ツール呼び出しを伴うループの `CloudflareAgentSDK` もエクスポートしています。デフォルトのモデルは `@cf/meta/llama-3.3-70b-instruct-fp8-fast` です。

## 設定

| 変数 | 用途 |
|---|---|
| `CLOUDFLARE_API_TOKEN` | 必須 |
| `CLOUDFLARE_ACCOUNT_ID` | 必須 |

`batch.enabled` はバッチツールを制御します。無効にするには、`omp plugin config set @omp-provider-capabilities/cloudflare batch.enabled false` を実行するか、プラグインの設定画面で変更し、OMP を再起動します。`scripts/install.sh` でインストールした場合は、代わりに `~/.omp/agent/config.yml` で `ompProviderCapabilities: {cloudflare: {batch.enabled: false}}` を設定してください。

## 制限事項

- Cloudflare では、キューに入ったバッチをキャンセルできません。
- 入力は各モデルのバッチスキーマに従います。`gpt-oss` は `maxTokens` を受け付けず、Llama 3.3 にはメッセージが 1 つのプロンプトに結合されて渡されます。
- ジョブは、プロンプトと結果も含めて、作業ディレクトリの `.batch-store.json` に保存されます。このファイルはバージョン管理に含めないでください。

## インストール

```sh
omp plugin install @omp-provider-capabilities/cloudflare
```

## 関連情報

- [パッケージの README（英語）](../../../../packages/cloudflare/README.md)
- [日本語の目次](../INDEX.md)
