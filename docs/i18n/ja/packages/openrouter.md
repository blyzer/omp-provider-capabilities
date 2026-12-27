# @omp-provider-capabilities/openrouter

OpenRouter のバッチとサーバー側ツールを OMPv1 から使えるようにします。640 以上のモデルを利用できます。

## ツール

| ツール | 機能 |
|---|---|
| `openrouter_batch_submit` | バッチを送信し、ジョブ ID を返します。1 つのバッチで使えるモデルは 1 つです |
| `openrouter_batch_job` | `action` に応じて動作します: `list`、`status`、`results`、`cancel` |
| `openrouter_server_side_call` | サーバー側ツールを使って Responses API を呼び出します（ベータ版） |

バッチは通常 50% 割引になります。

`openrouter_server_side_call` では、すべてのツールがデフォルトで無効です。

- **Advisor** と **Subagent** は、`advisorModel` または `subagentModel` にモデルを指定すると有効になります。
- **Fusion**、**Web Fetch**、**Image Generation**、**Shell**、**Web Search** は、それぞれのパラメーターで有効にします。Shell と Web Search については、OMPv1 の `bash` と `web_search` の使用をおすすめします。

このパッケージは、ツール呼び出しを伴うループの `OpenRouterAgentSDK` もエクスポートしています。デフォルトのモデルは `anthropic/claude-sonnet-5.6` です。

## 設定

| 変数 | 用途 |
|---|---|
| `OPENROUTER_API_KEY` | すべてのツールで必須 |

`batch.enabled` はバッチツールを、`tools.enabled` はそれ以外のツールを制御します。無効にするには、たとえば `omp plugin config set @omp-provider-capabilities/openrouter batch.enabled false` を実行するか、プラグインの設定画面で変更し、OMP を再起動します。`scripts/install.sh` でインストールした場合は、代わりに `~/.omp/agent/config.yml` で `ompProviderCapabilities: {openrouter: {batch.enabled: false}}` を設定してください。

## 制限事項

- モデルにバッチ用のバリアントが必要です。
- キャンセル機能は、OpenRouter が組織ごとに有効にします。OpenAI が実行していないバッチをキャンセルすると、完了済みの結果も失われますが、その分の料金は請求されます。
- Fusion は複数のモデルに問い合わせ、モデルごとに料金が発生します。
- ジョブは、プロンプトと結果も含めて、作業ディレクトリの `.batch-store.json` に保存されます。このファイルはバージョン管理に含めないでください。

## インストール

```sh
omp plugin install @omp-provider-capabilities/openrouter
```

## 関連情報

- [パッケージの README（英語）](../../../../packages/openrouter/README.md)
- [日本語の目次](../INDEX.md)
