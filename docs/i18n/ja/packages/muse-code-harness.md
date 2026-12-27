# @omp-provider-capabilities/muse-code-harness

公式の `@muse-code/sdk` と MSP（Muse Session Protocol）を使い、OMPv1 から Meta の Muse Code を外部のコーディングエージェントとして利用します。

## ツール

| ツール | 機能 |
|---|---|
| `muse_code_spawn` | `task` に指定したタスクで Muse Code のセッションを開始します。`workspacePath` と `model` は省略できます |
| `muse_code_status` | 状態を確認します。セッションが終了していれば、回答またはエラーも返します |
| `muse_code_cancel` | 実行中のセッションをキャンセルします |

Muse のモデルを独自のエージェントループで使うには、[meta](meta.md) を参照してください。

## 要件

- `@muse-code/sdk`（オプションの peer dependency）。
- Muse Code の CLI（`muse`）がインストールされ、認証が済んでいること。

## インストール

```sh
omp plugin install @omp-provider-capabilities/muse-code-harness
cd ~/.omp/plugins
npm install @muse-code/sdk
```

SDK は `~/.omp/plugins` 内にインストールしてください。ほかのディレクトリにインストールすると、プラグインから見つけられません。

## 設定

`museCodeHarness.enabled` を `false` にすると、このパッケージのツールは登録されません。無効にするには、`omp plugin config set @omp-provider-capabilities/muse-code-harness museCodeHarness.enabled false` を実行するか、プラグインの設定画面で変更し、OMP を再起動します。`scripts/install.sh` でインストールした場合は、代わりに `~/.omp/agent/config.yml` で `ompProviderCapabilities: {muse-code-harness: {enabled: false}}` を設定してください。

## 制限事項

- `muse_code_status` は、状態と経過時間を返します。セッションが終了していれば、エージェントの回答を `output` で、またはエラーを `error` で返します。実行が途中で失敗した場合、`output` は不完全なことがあります。
- **ツールは Muse Code の権限リクエストを拒否します**。応答できる人がいないためです。拒否したリクエストは `muse_code_status` の `declinedPermissions` に表示されます。確認なしですべて承認するには、`omp plugin config set @omp-provider-capabilities/muse-code-harness museCodeHarness.permissions approve` を実行して OMP を再起動します。この設定はすべてのプロジェクトに適用されるため、どのプロジェクトでも問題がない場合にだけ使ってください。プロジェクトのファイルや環境変数でこの設定を変更することはできません。`HOME` や `XDG_DATA_HOME` など、OMP のファイルの場所を決める変数がプロジェクトの `.env` ファイルで設定されている場合、そのプロジェクトでは常に拒否します。Linux で OMP のファイルを `~/.omp` 以外に置いている場合の `/fork` または `/restart` の後も同様です。また、`PI_CODING_AGENT_DIR` が相対パスの場合や、`XDG_DATA_HOME` が OMP のファイルを含むフォルダーにつながる相対パスの場合は、どの OS でも常に拒否します。`scripts/install.sh` でインストールした場合は、代わりに `~/.omp/agent/config.yml` で `ompProviderCapabilities: {muse-code-harness: {permissions: approve}}` を設定してください。ポリシーにより人による判断が必要とされているリクエストは、承認する設定にしても拒否されます。
- コードから使う場合、`createMuseCodeAdapter()` は応答を待ちます。`status().pendingApprovals` を読み取って `approve()` で応答するか、`permissions: "decline"` または `"approve"` を渡してください。
- モデルは、Muse Code の ID を使って `model` に指定します。省略すると、Muse Code のデフォルトのモデルが使われます。
- 質問に答えられる人がいないため、エージェントが質問のために停止することはありません。

## 関連情報

- [パッケージの README（英語）](../../../../packages/muse-code-harness/README.md)
- [日本語の目次](../INDEX.md)
