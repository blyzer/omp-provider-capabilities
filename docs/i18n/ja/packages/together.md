# @omp-provider-capabilities/together

Together AI のバッチを OMPv1 から使えるようにします。幅広いオープンソースモデルを利用できます。

## ツール

| ツール | 機能 |
|---|---|
| `together_batch_submit` | バッチを送信し、ジョブ ID を返します。1 つのバッチで使えるモデルは 1 つです |
| `together_batch_job` | `action` に応じて動作します: `list`、`status`、`results`、`cancel` |

このパッケージは、ツール呼び出しを伴うループの `TogetherAgentSDK` もエクスポートしています。デフォルトのモデルは `zai-org/GLM-5.3-Flash` です。

## 設定

| 変数 | 用途 |
|---|---|
| `TOGETHER_API_KEY` | 必須 |

`batch.enabled` はバッチツールを制御します。無効にするには、`omp plugin config set @omp-provider-capabilities/together batch.enabled false` を実行するか、プラグインの設定画面で変更し、OMP を再起動します。`scripts/install.sh` でインストールした場合は、代わりに `~/.omp/agent/config.yml` で `ompProviderCapabilities: {together: {batch.enabled: false}}` を設定してください。

## 制限事項

- チャットモデルにはバッチ割引がありません。利点は、バッチに別枠のレート制限が適用されることです。
- ジョブは、プロンプトと結果も含めて、作業ディレクトリの `.batch-store.json` に保存されます。このファイルはバージョン管理に含めないでください。

## インストール

```sh
omp plugin install @omp-provider-capabilities/together
```

## 関連情報

- [パッケージの README（英語）](../../../../packages/together/README.md)
- [日本語の目次](../INDEX.md)
