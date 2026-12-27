# @omp-provider-capabilities/kilo-code

OMPv1 から Kilo Code を外部のコーディングエージェントとして利用します。アダプターは `kilo acp` を実行し、[harness](harness.md) の ACP クライアントを通じてエージェントと通信します。

## ツール

| ツール | 機能 |
|---|---|
| `kilo_code_spawn` | `task` に指定したタスクで Kilo Code のセッションを開始します。`workspacePath` は省略できます |
| `kilo_code_status` | 状態を確認します。セッションが終了していれば、回答またはエラーも返します |
| `kilo_code_cancel` | 実行中のセッションをキャンセルします |

## 要件

- Kilo Code の CLI がインストールされ、認証が済んでいて、`kilo acp` を実行できること。

## インストール

```sh
omp plugin install @omp-provider-capabilities/kilo-code
```

## 設定

| 変数 | 用途 |
|---|---|
| `KILO_CODE_PATH` | `kilo` が PATH にない場合の、実行ファイルのパス |

`kilo-code.enabled` を `false` にすると、このパッケージのツールは登録されません。無効にするには、`omp plugin config set @omp-provider-capabilities/kilo-code kilo-code.enabled false` を実行するか、プラグインの設定画面で変更し、OMP を再起動します。`scripts/install.sh` でインストールした場合は、代わりに `~/.omp/agent/config.yml` で `ompProviderCapabilities: {kilo-code: {enabled: false}}` を設定してください。

## 制限事項

- セッションは有効な stdio 接続に依存します。OMP が終了すると、エージェントも終了します。
- `kilo_code_status` は、状態と経過時間を返します。セッションが終了していれば、エージェントの回答を `output` で、またはエラーを `error` で返します。実行が途中で失敗した場合、`output` は不完全なことがあります。トークン数は、エージェントが報告した場合にだけ表示されます。報告がなければ 0 になります。
- ツールは、エージェントの権限リクエストを自動で拒否します。応答できる人がいないためです。拒否したリクエストは `kilo_code_status` の `declinedPermissions` に表示されます。エージェントに必要な権限は、あらかじめ CLI 側で許可しておいてください。
- セッションを再開できるのは、コードからアダプターの `resume()` メソッドを使う場合だけです。

## その他のモード

Kilo Code には、サーバーモード（`kilo serve`）、既存のサーバーへの接続（`kilo attach`）、リモートリレー（`kilo remote`）もあります。Kilo のゲートウェイを独自のエージェントループで使うには、[kilo](kilo.md) を参照してください。

## 関連情報

- [パッケージの README（英語）](../../../../packages/kilo-code/README.md)
- [日本語の目次](../INDEX.md)
