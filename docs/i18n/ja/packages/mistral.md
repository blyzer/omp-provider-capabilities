# @omp-provider-capabilities/mistral

Mistral のバッチと組み込みツールを OMPv1 から使えるようにします。

## ツール

| ツール | 機能 |
|---|---|
| `mistral_batch_submit` | バッチを送信し、ジョブ ID を返します。1 つのバッチで使えるモデルは 1 つです |
| `mistral_batch_job` | `action` に応じて動作します: `list`、`status`、`results`、`cancel` |
| `mistral_agent_call` | 組み込みツールを使って Conversations API を呼び出します |

バッチは 50% 割引になります。

`mistral_agent_call` では、Code Interpreter がデフォルトで有効です。Image Generation、Document Library（`libraryIds`）、Connectors（`connectorIds`）、Web Search は任意で有効にできます。Web 検索には、OMPv1 の `web_search` の使用をおすすめします。呼び出しの内容は Mistral に保存されません。Connectors は、以前の `mcp` オプションに代わるものです。

このパッケージには、Chat Completions でツール呼び出しを伴うループを実行する `MistralAgentSDK` も含まれています。デフォルトのモデルは `mistral-large-latest` です。

## 設定

| 変数 | 用途 |
|---|---|
| `MISTRAL_API_KEY` | すべてのツールで必須 |

`batch.enabled` はバッチツールを、`tools.enabled` はそれ以外のツールを制御します。無効にするには、たとえば `omp plugin config set @omp-provider-capabilities/mistral batch.enabled false` を実行するか、プラグインの設定画面で変更し、OMP を再起動します。`scripts/install.sh` でインストールした場合は、代わりに `~/.omp/agent/config.yml` で `ompProviderCapabilities: {mistral: {batch.enabled: false}}` を設定してください。

## 制限事項

- ジョブは、プロンプトと結果も含めて、作業ディレクトリの `.batch-store.json` に保存されます。このファイルはバージョン管理に含めないでください。
- コーディングエージェントの Vibe を使うには、[mistral-vibe](mistral-vibe.md) をインストールしてください。

## インストール

```sh
omp plugin install @omp-provider-capabilities/mistral
```

## 関連情報

- [パッケージの README（英語）](../../../../packages/mistral/README.md)
- [日本語の目次](../INDEX.md)
