# @omp-provider-capabilities/openai

OpenAI のバッチとホスト型ツールを OMPv1 から使えるようにします。

## ツール

| ツール | 機能 |
|---|---|
| `openai_batch_submit` | バッチを送信し、ジョブ ID を返します。1 つのバッチで使えるモデルは 1 つです |
| `openai_batch_job` | `action` に応じて動作します: `list`、`status`、`results`、`cancel` |
| `openai_server_side_call` | OpenAI のホスト型ツールを使って Responses API を呼び出します |

バッチは 50% 割引になります。

`openai_server_side_call` では、Code Interpreter がデフォルトで有効です。File Search（`vectorStoreIds` が必要）、Image Generation、リモート MCP、Shell、Web Search は任意で有効にできます。Shell と Web Search については、OMPv1 の `bash` と `web_search` の使用をおすすめします。

このパッケージには、Responses API でツール呼び出しを伴うループを実行する `OpenAIAgentSDK` も含まれています。デフォルトのモデルは `gpt-6.1-sol` です。常に、コンストラクターに渡されたキーで OpenAI の HTTP API を呼び出します。`@openai/agents` は使わず、オプションの依存関係も必要ありません。

## 設定

| 変数 | 用途 |
|---|---|
| `OPENAI_API_KEY` | すべてのツールで必須 |

`batch.enabled` はバッチツールを、`tools.enabled` はそれ以外のツールを制御します。無効にするには、たとえば `omp plugin config set @omp-provider-capabilities/openai batch.enabled false` を実行するか、プラグインの設定画面で変更し、OMP を再起動します。`scripts/install.sh` でインストールした場合は、代わりに `~/.omp/agent/config.yml` で `ompProviderCapabilities: {openai: {batch.enabled: false}}` を設定してください。

## 制限事項

- **リモート MCP のツールは、承認を求めずに実行されます**。信頼できるサーバーだけを指定し、`allowedTools` で使えるツールを制限してください。
- ジョブは、プロンプトと結果も含めて、作業ディレクトリの `.batch-store.json` に保存されます。このファイルはバージョン管理に含めないでください。

## インストール

```sh
omp plugin install @omp-provider-capabilities/openai
```

## 関連情報

- [パッケージの README（英語）](../../../../packages/openai/README.md)
- [日本語の目次](../INDEX.md)
