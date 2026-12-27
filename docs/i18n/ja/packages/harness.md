# @omp-provider-capabilities/harness

すべてのハーネスアダプターに共通する基盤ライブラリです。拡張機能ではないため、ツールは登録しません。使いたいエージェントのアダプターをインストールすれば、このライブラリも依存関係としてインストールされます。

## エクスポートする内容

- **`HarnessDriver`**: 外部のコーディングエージェントを制御するための統一インターフェース。
- **`HarnessCapabilities`**、**`HarnessSession`**、**`HarnessEvent`**: 正規化された機能、セッション、イベント。
- **`SessionManager`**: セッションの追跡、状態遷移、累積使用量の管理。
- **`AcpClient`**: JSON-RPC 2.0 と stdio を使う ACP（Agent Client Protocol）クライアント。
- **`JsonRpcTransport`**: JSON-RPC 2.0 のトランスポート層。

## 利用できるアダプター

- **SDK を使うもの**: [claude-code](claude-code.md)、[codex](codex.md)、[google-adk](google-adk.md)、[copilot](copilot.md)、[muse-code-harness](muse-code-harness.md)、[opencode-harness](opencode-harness.md)。
- **ACP を使うもの**: [grok-build](grok-build.md)、[dsh](dsh.md)、[kimi-code](kimi-code.md)、[kiro-harness](kiro-harness.md)、[kilo-code](kilo-code.md)、[mistral-vibe](mistral-vibe.md)。

## ACP には有効な stdio 接続が必要

エージェントは OMP の子プロセスとして動作し、OMP が終了するとエージェントも終了します。そのため、ACP アダプターは対話型のセッションや、IDE などのツールとの連携には適していますが、OMP の終了後も続ける必要があるバックグラウンドのタスクや CI/CD には向いていません。

そのような場合は、開発元の CLI を直接使ってください。

| プロバイダー | モード | コマンド |
|---|---|---|
| Grok Build | ヘッドレス | `grok -p "prompt" --output-format json` |
| Grok Build | ヘッドレス（ストリーミング） | `grok -p "prompt" --output-format streaming-json` |
| Grok Build | WebSocket サーバー | `grok agent serve --bind 127.0.0.1:2419 --secret <token>` |
| Grok Build | WebSocket リレー | `grok agent headless --grok-ws-url wss://relay` |
| DeepSeek | ヘッドレス | `dsh --profile headless "job" --json` |
| DeepSeek | ヘッドレスでの再開 | `dsh --profile headless "job" --session-id <id>` |

## インストール

```sh
npm install @omp-provider-capabilities/harness
```

このコマンドが必要なのは、独自のアダプターを作成する場合だけです。ライブラリを必要とするパッケージは、自動でインストールします。

## 関連情報

- [パッケージの README（英語）](../../../../packages/harness/README.md)
- [日本語の目次](../INDEX.md)
