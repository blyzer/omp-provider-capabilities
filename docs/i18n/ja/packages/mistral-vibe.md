# @omp-provider-capabilities/mistral-vibe

OMPv1 から Mistral Vibe を外部のコーディングエージェントとして利用します。アダプターは開発元の ACP バイナリである `vibe-acp` を実行し、[harness](harness.md) のクライアントを通じて通信します。Mistral API のバッチとツールは [mistral](mistral.md) にあります。

## ツール

| ツール | 機能 |
|---|---|
| `mistral_vibe_spawn` | `task` に指定したタスクで Mistral Vibe のセッションを開始します。`workspacePath` は省略できます |
| `mistral_vibe_status` | 状態を確認します。セッションが終了していれば、回答またはエラーも返します |
| `mistral_vibe_cancel` | 実行中のセッションをキャンセルします |

## 要件

`vibe` と `vibe-acp` を含む Vibe CLI をインストールします。

```sh
curl -LsSf https://mistral.ai/vibe/install.sh | bash
# または: uv tool install --python 3.14 mistral-vibe

command -v vibe-acp
```

次に `vibe` を一度実行し、ブラウザーまたは API キーで認証します。Vibe は設定を `~/.vibe/` に保存します。

## インストール

```sh
omp plugin install @omp-provider-capabilities/mistral-vibe
```

## 設定

| 変数 | 用途 |
|---|---|
| `MISTRAL_VIBE_ACP_PATH` | `vibe-acp` が PATH にない場合の、実行ファイルのパス |
| `VIBE_ACP_PATH` | 代替の変数。上の変数が設定されていない場合に使われます |

`mistral-vibe.enabled` を `false` にすると、このパッケージのツールは登録されません。無効にするには、`omp plugin config set @omp-provider-capabilities/mistral-vibe mistral-vibe.enabled false` を実行するか、プラグインの設定画面で変更し、OMP を再起動します。`scripts/install.sh` でインストールした場合は、代わりに `~/.omp/agent/config.yml` で `ompProviderCapabilities: {mistral-vibe: {enabled: false}}` を設定してください。

## 制限事項

- セッションは有効な stdio 接続に依存します。OMP が終了すると、エージェントも終了します。
- `mistral_vibe_status` は、状態と経過時間を返します。セッションが終了していれば、エージェントの回答を `output` で、またはエラーを `error` で返します。実行が途中で失敗した場合、`output` は不完全なことがあります。トークン数は、エージェントが報告した場合にだけ表示されます。報告がなければ 0 になります。
- ツールは、エージェントの権限リクエストを自動で拒否します。応答できる人がいないためです。拒否したリクエストは `mistral_vibe_status` の `declinedPermissions` に表示されます。エージェントに必要な権限は、あらかじめ CLI 側で許可しておいてください。
- セッションを再開できるのは、コードからアダプターの `resume()` メソッドを使う場合だけです。

## 開発元のドキュメント

- [ほかの IDE で Vibe を使う（英語）](https://docs.mistral.ai/vibe/code/use-vibe-in-other-ides)
- [ACP の設定（英語）](https://github.com/mistralai/mistral-vibe/blob/main/docs/acp-setup.md)

## 関連情報

- [パッケージの README（英語）](../../../../packages/mistral-vibe/README.md)
- [日本語の目次](../INDEX.md)
