# @omp-provider-capabilities/opencode-harness

公式の `@opencode/sdk` を使い、OMPv1 から OpenCode を外部のコーディングエージェントとして利用します。

## ツール

| ツール | 機能 |
|---|---|
| `opencode_spawn` | `task` に指定したタスクで OpenCode のセッションを開始します。`workspacePath` と `model` は省略できます |
| `opencode_status` | 状態を確認します。セッションが終了していれば、回答またはエラーも返します |
| `opencode_cancel` | 実行中のセッションをキャンセルします |

このアダプターとは別に、OpenCode にはサーバーモード（`opencode serve`）と Web インターフェース（`opencode web`）もあります。

## 要件

- `@opencode/sdk`（オプションの peer dependency）。
- OpenCode の CLI がインストールされ、認証が済んでいること。

## インストール

```sh
omp plugin install @omp-provider-capabilities/opencode-harness
cd ~/.omp/plugins
npm install @opencode/sdk
```

SDK は `~/.omp/plugins` 内にインストールしてください。ほかのディレクトリにインストールすると、プラグインから見つけられません。

## 設定

`opencodeHarness.enabled` を `false` にすると、このパッケージのツールは登録されません。無効にするには、`omp plugin config set @omp-provider-capabilities/opencode-harness opencodeHarness.enabled false` を実行するか、プラグインの設定画面で変更し、OMP を再起動します。`scripts/install.sh` でインストールした場合は、代わりに `~/.omp/agent/config.yml` で `ompProviderCapabilities: {opencode-harness: {enabled: false}}` を設定してください。

## 制限事項

- `opencode_status` は、状態と経過時間を返します。セッションが終了していれば、エージェントの回答を `output` で、またはエラーを `error` で返します。実行が途中で失敗した場合、`output` は不完全なことがあります。
- `usage` は、サブエージェントの分も含め、すべてのモデル呼び出しのトークン数の合計です。`requests` はエージェントのステップ数の合計です。OpenCode が見積もったドル建てのコストも合計します。`inputTokens` にキャッシュ済みのトークンは含まれません。
- OpenCode の設定によってエージェントが権限を求めた場合、応答できる人がいないため、**ツールはそのリクエストを拒否します**。拒否したリクエストは `opencode_status` の `declinedPermissions` に表示されます。エージェントは、その権限なしで処理を続けます。許可したいものは、OpenCode の設定で `allow` にしてください。ユーザーへの質問も破棄されます。
- コードから使う場合、`createOpenCodeAdapter()` は応答を待ちます。`status().pendingApprovals` を読み取って `approve()` で応答するか、`permissions: "decline"` または `"approve"` を渡してください。承認はそのリクエストにだけ有効です。1 つを拒否すると、同じステップのほかのリクエストも拒否されます。
- セッションは、サブエージェントとバックグラウンドのコマンドも終了するまで続きます。サーバーは自然に終了することがないため、コマンドだけが残った場合の待ち時間は最大 10 分で、その後 OpenCode がコマンドを停止します。コードから使う場合は、`shellWaitMs` で変更できます。
- モデルは、OpenCode の ID を使って `model` に `provider/model` の形式で指定します。省略すると、OpenCode の設定にあるモデルが使われます。

## 関連情報

- [パッケージの README（英語）](../../../../packages/opencode-harness/README.md)
- [日本語の目次](../INDEX.md)
