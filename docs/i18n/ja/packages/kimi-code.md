# @omp-provider-capabilities/kimi-code

OMPv1 から Kimi Code を外部のコーディングエージェントとして利用します。アダプターは `kimi acp` を実行し、[harness](harness.md) の ACP クライアントを通じてエージェントと通信します。

## ツール

| ツール | 機能 |
|---|---|
| `kimi_code_spawn` | `task` に指定したタスクで Kimi Code のセッションを開始します。`workspacePath` は省略できます |
| `kimi_code_status` | 状態を確認します。セッションが終了していれば、回答またはエラーも返します |
| `kimi_code_cancel` | 実行中のセッションをキャンセルします |

## 要件

- Kimi Code の CLI がインストールされ、認証が済んでいて、`kimi acp` を実行できること。

## インストール

```sh
omp plugin install @omp-provider-capabilities/kimi-code
```

## 設定

| 変数 | 用途 |
|---|---|
| `KIMI_CODE_PATH` | `kimi` が PATH にない場合の、実行ファイルのパス |

`kimi-code.enabled` を `false` にすると、このパッケージのツールは登録されません。無効にするには、`omp plugin config set @omp-provider-capabilities/kimi-code kimi-code.enabled false` を実行するか、プラグインの設定画面で変更し、OMP を再起動します。`scripts/install.sh` でインストールした場合は、代わりに `~/.omp/agent/config.yml` で `ompProviderCapabilities: {kimi-code: {enabled: false}}` を設定してください。

## 制限事項

- セッションは有効な stdio 接続に依存します。OMP が終了すると、エージェントも終了します。
- `kimi_code_status` は、状態と経過時間を返します。セッションが終了していれば、エージェントの回答を `output` で、またはエラーを `error` で返します。実行が途中で失敗した場合、`output` は不完全なことがあります。トークン数は、エージェントが報告した場合にだけ表示されます。報告がなければ 0 になります。
- ツールは、エージェントの権限リクエストを自動で拒否します。応答できる人がいないためです。拒否したリクエストは `kimi_code_status` の `declinedPermissions` に表示されます。エージェントに必要な権限は、あらかじめ CLI 側で許可しておいてください。
- セッションを再開できるのは、コードからアダプターの `resume()` メソッドを使う場合だけです。

## その他のモード

Kimi Code には、REST API と WebSocket を備えた Web サーバー（`kimi web`）と、ヘッドレスモード（`kimi -p`）もあります。Kimi のモデルを独自のエージェントループで使うには、[kimi](kimi.md) を参照してください。

## 関連情報

- [パッケージの README（英語）](../../../../packages/kimi-code/README.md)
- [日本語の目次](../INDEX.md)
