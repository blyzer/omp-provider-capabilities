# @omp-provider-capabilities/qwen

Qwen（Alibaba/Dashscope）のバッチを、OpenAI 互換 API を通じて OMPv1 から使えるようにします。

## ツール

| ツール | 機能 |
|---|---|
| `qwen_batch_submit` | バッチを送信し、ジョブ ID を返します。1 つのバッチで使えるモデルは 1 つです |
| `qwen_batch_job` | `action` に応じて動作します: `list`、`status`、`results`、`cancel` |

バッチは 50% 割引になり、256K のコンテキストに対応しています。

このパッケージは、ツール呼び出しを伴うループの `QwenAgentSDK` もエクスポートしています。デフォルトのモデルは `qwen3.7-plus` です。

## 設定

| 変数 | 用途 |
|---|---|
| `DASHSCOPE_API_KEY` | 必須 |
| `DASHSCOPE_BATCH_BASE_URL` | 任意。バッチのエンドポイントを変更します |

キーはリージョンごとに異なります。デフォルトでは北京のエンドポイントを使います。シンガポールのキーを使う場合は、次のように設定してください。

```sh
export DASHSCOPE_BATCH_BASE_URL=https://dashscope-intl.aliyuncs.com/compatible-mode
```

`batch.enabled` はバッチツールを制御します。無効にするには、`omp plugin config set @omp-provider-capabilities/qwen batch.enabled false` を実行するか、プラグインの設定画面で変更し、OMP を再起動します。`scripts/install.sh` でインストールした場合は、代わりに `~/.omp/agent/config.yml` で `ompProviderCapabilities: {qwen: {batch.enabled: false}}` を設定してください。

## 制限事項

- ジョブは、プロンプトと結果も含めて、作業ディレクトリの `.batch-store.json` に保存されます。このファイルはバージョン管理に含めないでください。

## インストール

```sh
omp plugin install @omp-provider-capabilities/qwen
```

## 関連情報

- [パッケージの README（英語）](../../../../packages/qwen/README.md)
- [日本語の目次](../INDEX.md)
