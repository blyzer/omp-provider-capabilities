# @omp-provider-capabilities/core

ほかのパッケージが共有する基盤ライブラリです。拡張機能ではないため、ツールは登録しません。通常は、プロバイダーやハーネスの依存関係として自動でインストールされます。

## 提供する機能

- **バッチ**: ステートマシン、JSON による永続化、適格性の判定、OpenAI 互換 API 用のクライアント、そして `*_batch_submit` と `*_batch_job` の各ツールを作成する `registerBatchTools`。
- **認証情報**: `CredentialResolver` は、各バッチ API に必要な環境変数があるかどうかだけを確認します。認証は OMP が担当します。
- **機能レジストリ**: `CapabilityRegistry` と `BetaFeatureRegistry` が、各プロバイダーの対応機能を記述します。
- **エージェントループ**: `AgentSDK` インターフェース、`AgentSDKRegistry`、関数 `runAgentLoop`、`runChatCompletionsAgent`、`runResponsesAgent`。
- **MCP**: 公式の `@modelcontextprotocol/sdk` を再エクスポートし、`createMCPServer` などの補助関数を加えています。
- **設定**: `getSettings`、`writeSettings`、`getAllSettings`。
- **テーブルによるプロバイダーの登録**: `anonymous-providers` が使用する `createTableRegistrar`。

## 設定

`getSettings` は、`~/.omp/agent/config.yml` の `ompProviderCapabilities` セクションを読み取ります。環境変数 `OMP_PROVIDER_CAPABILITIES_*` はファイルより優先されます。`PI_CODING_AGENT_DIR` を設定している場合は、そのディレクトリでファイルを探します。

## インストール

```sh
npm install @omp-provider-capabilities/core
```

このコマンドが必要なのは、自分のコードからライブラリをインポートする場合だけです。ライブラリを必要とするパッケージは、自動でインストールします。

## 関連情報

- [パッケージの README（英語）](../../../../packages/core/README.md)
- [日本語の目次](../INDEX.md)
