# @omp-provider-capabilities/anthropic

Anthropic のバッチとサーバー側ツールを、HTTP の直接呼び出しで OMPv1 から使えるようにします。OMPv1 がネイティブで備えている Watchdog Advisor、カタログのストリーミング、チャットのプロンプトキャッシュを置き換えるものではありません。

## ツール

| ツール | 機能 |
|---|---|
| `anthropic_batch_submit` | バッチを送信し、ジョブ ID を返します |
| `anthropic_batch_job` | `action` に応じて動作します: `list`、`status`、`results`、`cancel` |
| `anthropic_advisor_call` | Advisor Tool（`advisor_20260301`）: 実行役のモデルが、ターンの途中でアドバイザー役のモデルに相談します。Watchdog Advisor とは別のものです |
| `anthropic_tool_search_call` | Tool Search: 自分のツールを `tools` に渡すと、遅延読み込みとして送信されます |
| `anthropic_programmatic_call` | Programmatic Tool Calling: Claude がコード実行の中から自分のツールを呼び出します |

呼び出しの結果は、未加工のレスポンスとして返されます。拡張機能がツールを実行することはありません。ツールは自分で実行し、その結果を送信する必要があります。

このパッケージには、エージェントループの `AnthropicAgentSDK` も含まれています。独自のツールや履歴を渡す場合は Messages API を使います。それ以外の場合、`@anthropic-ai/claude-agent-sdk` がインストールされていればそれを使います。これは Claude Code の実行環境であり、Read、Edit、Bash などの**独自のローカルツールを備えています**。インストールされていなければ、この場合も Messages API を使います。

## 設定

| 変数 | 用途 |
|---|---|
| `ANTHROPIC_API_KEY` | すべてのツールで必須 |

デフォルト値は、アドバイザーとエージェントのモデルがどちらも `claude-opus-5-6`（実行役が Fable、または Mythos 5.1 以降の場合、アドバイザーは `claude-fable-5-2`）、`maxTokens` が 16000 です。省略可能なパラメーター `effort` は `output_config.effort` に対応します。

`batch.enabled` はバッチツールを、`tools.enabled` はそれ以外のツールを制御します。無効にするには、たとえば `omp plugin config set @omp-provider-capabilities/anthropic batch.enabled false` を実行するか、プラグインの設定画面で変更し、OMP を再起動します。`scripts/install.sh` でインストールした場合は、代わりに `~/.omp/agent/config.yml` で `ompProviderCapabilities: {anthropic: {batch.enabled: false}}` を設定してください。

## 制限事項

- Opus 5.6 と Fable では、30 日間のデータ保持が必須です。組織でデータ保持期間をゼロにしている場合は、`advisorModel: "claude-opus-5-5"` を指定してください。
- ジョブは、プロンプトと結果も含めて、作業ディレクトリの `.batch-store.json` に保存されます。このファイルはバージョン管理に含めないでください。
- Claude Code のセッションには [claude-code](claude-code.md) を使ってください。

## インストール

```sh
omp plugin install @omp-provider-capabilities/anthropic
```

## 関連情報

- [パッケージの README（英語）](../../../../packages/anthropic/README.md)
- [日本語の目次](../INDEX.md)
