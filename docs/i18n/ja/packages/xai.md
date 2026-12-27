# @omp-provider-capabilities/xai

xAI のバッチとエージェント型ツールを OMPv1 から使えるようにします。

## ツール

| ツール | 機能 |
|---|---|
| `xai_batch_submit` | バッチを送信し、ジョブ ID を返します |
| `xai_batch_job` | `action` に応じて動作します: `list`、`status`、`results`、`cancel` |
| `xai_agentic_call` | xAI の組み込みツールを使って Responses API を呼び出します |

xAI が割引対象としているモデルでは、バッチが 20% 割引になります。

`xai_agentic_call` では、コード実行がデフォルトで有効です。X Search、Collections Search（`collectionIds` が必要）、Image Generation、リモート MCP、Web Search は任意で有効にできます。Web 検索には、OMPv1 の `web_search` の使用をおすすめします。

このパッケージには、Responses API でツール呼び出しを伴うループを実行する `xAIAgentSDK` も含まれています。デフォルトのモデルは `grok-4.6` です。

## 設定

| 変数 | 用途 |
|---|---|
| `XAI_API_KEY` | すべてのツールで必須 |

`batch.enabled` はバッチツールを、`tools.enabled` はそれ以外のツールを制御します。無効にするには、たとえば `omp plugin config set @omp-provider-capabilities/xai batch.enabled false` を実行するか、プラグインの設定画面で変更し、OMP を再起動します。`scripts/install.sh` でインストールした場合は、代わりに `~/.omp/agent/config.yml` で `ompProviderCapabilities: {xai: {batch.enabled: false}}` を設定してください。

## 制限事項

- **リモート MCP のツールは、承認を求めずに実行されます**。信頼できるサーバーだけを指定し、`allowedTools` で使えるツールを制限してください。
- ジョブは、プロンプトと結果も含めて、作業ディレクトリの `.batch-store.json` に保存されます。このファイルはバージョン管理に含めないでください。
- Grok Build を外部エージェントとして使うには、[grok-build](grok-build.md) をインストールしてください。

## インストール

```sh
omp plugin install @omp-provider-capabilities/xai
```

## 関連情報

- [パッケージの README（英語）](../../../../packages/xai/README.md)
- [日本語の目次](../INDEX.md)
