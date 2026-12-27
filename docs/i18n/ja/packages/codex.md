# @omp-provider-capabilities/codex

公式の `@openai/codex-sdk` を使い、OMPv1 から OpenAI Codex を外部のコーディングエージェントとして利用します。チャットプロバイダーを追加するものではありません。推論には、引き続き OMP ネイティブの `openai-codex-*` を使います。

## ツール

| ツール | 機能 |
|---|---|
| `codex_spawn` | `task` に指定したタスクで Codex のセッションを開始します。`workspacePath` と `model` は省略できます |
| `codex_status` | 状態を確認します。セッションが終了していれば、回答またはエラーも返します |
| `codex_cancel` | 実行中のセッションをキャンセルします |

アダプターは `thread.runStreamed()` でイベントをストリーミングし、`turn.completed` イベントから使用量を取得します。

## 要件

- `@openai/codex-sdk`（オプションの peer dependency）。
- Codex CLI または ChatGPT でサインイン済みであること、または `OPENAI_API_KEY` が設定されていること。`OPENAI_API_KEY` が未設定の場合は `CODEX_API_KEY` を使います。

## インストール

```sh
omp plugin install @omp-provider-capabilities/codex
cd ~/.omp/plugins
npm install @openai/codex-sdk
```

SDK は `~/.omp/plugins` 内にインストールしてください。ほかのディレクトリにインストールすると、プラグインから見つけられません。

## 設定

`codex.enabled` を `false` にすると、このパッケージのツールは登録されません。無効にするには、`omp plugin config set @omp-provider-capabilities/codex codex.enabled false` を実行するか、プラグインの設定画面で変更し、OMP を再起動します。`scripts/install.sh` でインストールした場合は、代わりに `~/.omp/agent/config.yml` で `ompProviderCapabilities: {codex: {enabled: false}}` を設定してください。

## 制限事項

- `codex_status` は、状態と経過時間を返します。セッションが終了していれば、エージェントの回答を `output` で、またはエラーを `error` で返します。実行が途中で失敗した場合、`output` は不完全なことがあります。
- エージェントからの権限リクエストに、OMP のツールから応答することはできません。権限は Codex 側で設定してください。
- Codex は、ディレクトリが Git リポジトリかどうかを確認せずに起動します。指定する `workspacePath` をよく確認してください。

## 関連情報

- [パッケージの README（英語）](../../../../packages/codex/README.md)
- [日本語の目次](../INDEX.md)
