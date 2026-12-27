# @omp-provider-capabilities/claude-code

公式の `@anthropic-ai/claude-agent-sdk` を使い、OMPv1 から Claude Code を外部のコーディングエージェントとして利用します。

## ツール

| ツール | 機能 |
|---|---|
| `claude_code_spawn` | `task` に指定したタスクで Claude Code のセッションを開始します。`workspacePath` と `model` は省略できます |
| `claude_code_status` | 状態を確認します。セッションが終了していれば、回答またはエラーも返します |
| `claude_code_cancel` | 実行中のセッションをキャンセルします |

コードから使えるように、`ClaudeCodeAdapter` と `createClaudeCodeAdapter` もエクスポートしています。

## 要件

- `@anthropic-ai/claude-agent-sdk`（オプションの peer dependency）。
- Claude Code CLI がインストールされていること。
- `ANTHROPIC_API_KEY` が設定されていること。CLI にサインインしている場合でも必須です。設定されていないと、`claude_code_spawn` はエラーを返します。

## インストール

```sh
omp plugin install @omp-provider-capabilities/claude-code
cd ~/.omp/plugins
npm install @anthropic-ai/claude-agent-sdk
```

SDK は `~/.omp/plugins` 内にインストールしてください。ほかのディレクトリにインストールすると、プラグインから見つけられません。

## 設定

`claudeCode.enabled` を `false` にすると、このパッケージのツールは登録されません。`claudeCode.model` は、`claude_code_spawn` に `model` が渡されなかったときに使うモデルです。無効にするには、`omp plugin config set @omp-provider-capabilities/claude-code claudeCode.enabled false` を実行するか、プラグインの設定画面で変更し、OMP を再起動します。`scripts/install.sh` でインストールした場合は、代わりに `~/.omp/agent/config.yml` で `ompProviderCapabilities: {claude-code: {enabled: false}}` を設定してください。

## 制限事項

- `claude_code_status` は、状態と経過時間を返します。セッションが終了していれば、エージェントの回答を `output` で、またはエラーを `error` で返します。実行が途中で失敗した場合、`output` は不完全なことがあります。
- セッションは権限モード `acceptEdits` で動作します。つまり、**Claude Code は確認を求めずにワークスペースのファイルを編集します**。ただし、`.git/hooks` 内のファイルなど、保護されたファイルは除きます。それ以外で権限が必要な操作は、応答できる人がいないため拒否されます。`npm test` など、ほとんどのシェルコマンドも対象です。拒否された操作は `claude_code_status` の `declinedPermissions` に表示されます。エージェントはその手順を飛ばして続行するため、一部が実行されていなくてもセッションが `completed` で終わることがあります。すべてのプロジェクトでコマンドを許可するには、`~/.claude/settings.json` にルールを追加します（例：`{"permissions": {"allow": ["Bash(npm test:*)"]}}`）。このルールは、`npm test -- $(date)` のようにコマンド置換を含むコマンドには適用されません。その場合は、コマンドをそのまま書いたルール `Bash(npm test -- $(date))` が必要です。1 セッションの上限は 50 ターンです。

## 関連情報

- [パッケージの README（英語）](../../../../packages/claude-code/README.md)
- [日本語の目次](../INDEX.md)
