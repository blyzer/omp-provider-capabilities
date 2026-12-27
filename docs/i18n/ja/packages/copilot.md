# @omp-provider-capabilities/copilot

公式の `@microsoft/copilot-sdk` を使い、OMPv1 から GitHub Copilot を外部のコーディングエージェントとして利用します。

## ツール

| ツール | 機能 |
|---|---|
| `copilot_spawn` | `task` に指定したタスクで GitHub Copilot のセッションを開始します。`workspacePath` と `model` は省略できます |
| `copilot_status` | 状態を確認します。セッションが終了していれば、回答またはエラーも返します |
| `copilot_cancel` | 実行中のセッションをキャンセルします |

コードから使うこともできます。

```typescript
import { createCopilotAdapter } from "@omp-provider-capabilities/copilot";

const adapter = createCopilotAdapter({ permissions: "decline" });
const session = await adapter.start({
  task: "Implement a binary search tree",
  workspacePath: "/path/to/project",
});

for await (const event of adapter.events(session)) {
  console.log(event.type, event);
}

await adapter.dispose();
```

## 要件

- `@microsoft/copilot-sdk`（オプションの peer dependency）。インストールされていない場合、セッションは失敗し、インストール方法を示すエラーが表示されます。

## インストール

```sh
omp plugin install @omp-provider-capabilities/copilot
cd ~/.omp/plugins
npm install @microsoft/copilot-sdk
```

SDK は `~/.omp/plugins` 内にインストールしてください。ほかのディレクトリにインストールすると、プラグインから見つけられません。

## 設定

`copilot.enabled` を `false` にすると、このパッケージのツールは登録されません。無効にするには、`omp plugin config set @omp-provider-capabilities/copilot copilot.enabled false` を実行するか、プラグインの設定画面で変更し、OMP を再起動します。`scripts/install.sh` でインストールした場合は、代わりに `~/.omp/agent/config.yml` で `ompProviderCapabilities: {copilot: {enabled: false}}` を設定してください。

## 制限事項

- `copilot_status` は、状態と経過時間を返します。セッションが終了していれば、エージェントの回答を `output` で、またはエラーを `error` で返します。実行が途中で失敗した場合、`output` は不完全なことがあります。
- `usage` は、サブエージェントの分も含め、すべてのモデル呼び出しのトークン数とリクエスト数の合計です。`inputTokens` にはキャッシュ済みのトークンも含まれます。Copilot はドル建てのコストを報告しないため、コストは含まれません。
- **ツールは Copilot の権限リクエストを拒否します**。応答できる人がいないためです。拒否したリクエストは `copilot_status` の `declinedPermissions` に表示されます。確認なしですべて承認するには、`omp plugin config set @omp-provider-capabilities/copilot copilot.permissions approve` を実行して OMP を再起動します。この設定はすべてのプロジェクトに適用されるため、どのプロジェクトでも問題がない場合にだけ使ってください。プロジェクトのファイルや環境変数でこの設定を変更することはできません。`HOME` や `XDG_DATA_HOME` など、OMP のファイルの場所を決める変数がプロジェクトの `.env` ファイルで設定されている場合、そのプロジェクトでは常に拒否します。Linux で OMP のファイルを `~/.omp` 以外に置いている場合の `/fork` または `/restart` の後も同様です。また、`PI_CODING_AGENT_DIR` が相対パスの場合や、`XDG_DATA_HOME` が OMP のファイルを含むフォルダーにつながる相対パスの場合は、どの OS でも常に拒否します。`scripts/install.sh` でインストールした場合は、代わりに `~/.omp/agent/config.yml` で `ompProviderCapabilities: {copilot: {permissions: approve}}` を設定してください。ポリシーにより人による判断が必要とされているリクエストは、承認する設定にしても拒否されます。
- コードから使う場合、`createCopilotAdapter()` は応答を待ちます。`status().pendingApprovals` を読み取って `approve()` で応答するか、`permissions: "decline"` または `"approve"` を渡してください。
- 複数のセッションを同時に実行できますが、セッションの永続化と再開には対応していません。
- モデルは、Copilot の ID を使って `model` に指定します。省略すると、Copilot のデフォルトのモデルが使われます。

## 関連情報

- [パッケージの README（英語）](../../../../packages/copilot/README.md)
- [日本語の目次](../INDEX.md)
