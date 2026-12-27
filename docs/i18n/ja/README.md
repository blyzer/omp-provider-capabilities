# OMP Provider Capabilities

OMPv1 向けの **OMP 外部エージェント**です。開発元の SDK や ACP を利用するハーネス、プロバイダーの**バッチ** API、開発元の**サーバー側ツール**（Anthropic の Advisor Tool、OpenAI / xAI / Mistral のホスト型ツールなど）を提供します。Watchdog Advisor、web_search、認証、カタログ、Antigravity、チャットのプロンプトキャッシュなど、OMPv1 がネイティブで備えている機能はそちらを優先します。どちらを使うかは**プロバイダーごとに個別に判断**しており、その内容は [`docs/research/provider-capabilities/19-native-first-cutover.md`](../../research/provider-capabilities/19-native-first-cutover.md)（英語）にまとめています。

**リポジトリ内のパッケージ 31 個** · **インストール可能な推奨拡張機能 20 個** · **core + harness ライブラリ** · **`bun test` によるテスト**

## パッケージ

### 基盤

| パッケージ | 説明 |
|---|---|
| [`@omp-provider-capabilities/core`](packages/core.md) | 共通基盤: バッチのステートマシン、永続化、適格性の判定、機能レジストリ、公式 MCP SDK、設定の自動検出 |
| [`@omp-provider-capabilities/harness`](packages/harness.md) | ハーネスの共通基盤: ドライバーの規約、型、セッション管理、ACP プロトコルクライアント、JSON-RPC トランスポート |

### プロバイダーパッケージ（17）

| パッケージ | 説明 |
|---|---|
| [`@omp-provider-capabilities/anthropic`](packages/anthropic.md) | Anthropic: バッチ、Advisor Tool / Tool Search / Programmatic Tools（HTTP 直接呼び出し）、Agent SDK ラッパー |
| [`@omp-provider-capabilities/openai`](packages/openai.md) | OpenAI: バッチ API、サーバー側ツール、Agent SDK ラッパー |
| [`@omp-provider-capabilities/xai`](packages/xai.md) | xAI: バッチ API、エージェント型ツール、Agent SDK ラッパー |
| [`@omp-provider-capabilities/openrouter`](packages/openrouter.md) | OpenRouter: バッチ API、サーバー側ツール、Agent SDK ラッパー |
| [`@omp-provider-capabilities/qwen`](packages/qwen.md) | Qwen/Alibaba: バッチ API（OpenAI 互換）、Agent SDK ラッパー |
| [`@omp-provider-capabilities/together`](packages/together.md) | Together AI: バッチ API（OpenAI 互換）、Agent SDK ラッパー |
| [`@omp-provider-capabilities/mistral`](packages/mistral.md) | Mistral: バッチ API、Agents API、Agent SDK ラッパー |
| [`@omp-provider-capabilities/cloudflare`](packages/cloudflare.md) | Cloudflare Workers AI: 非同期バッチ（キュー方式）、Agent SDK ラッパー |
| [`@omp-provider-capabilities/anonymous-providers`](packages/anonymous-providers.md) | アカウント不要の無料モデル（Kilo の無料モデル、AI Horde）。いずれも有効にするまでは無効です |
| [`google`](packages/google.md) … [`junie`](packages/junie.md) | **推奨対象外**: OMPv1 がすでにカタログとストリーミングに対応しています。[ネイティブ優先への切り替えに関する文書（英語）](../../research/provider-capabilities/19-native-first-cutover.md)を参照してください |

### ハーネスアダプター（12）

ハーネスアダプターはそれぞれ個別にインストールでき、OMP ツールを自動で登録します。必要なものだけをインストールしてください。

推奨ハーネスパッケージは、いずれも次の 3 つの OMP ツールを登録します。
- **`*_spawn`** — 新しいセッションを開始します
- **`*_status`** — セッションの状態を確認し、完了していればエージェントの回答を取得します
- **`*_cancel`** — 実行中のセッションをキャンセルします

| パッケージ | SDK/プロトコル | OMP ツール |
|---|---|---|
| [`@omp-provider-capabilities/claude-code`](packages/claude-code.md) | `@anthropic-ai/claude-agent-sdk` | `claude_code_spawn`, `claude_code_status`, `claude_code_cancel` |
| [`@omp-provider-capabilities/codex`](packages/codex.md) | `@openai/codex-sdk` | `codex_spawn`, `codex_status`, `codex_cancel` |
| [`@omp-provider-capabilities/google-adk`](packages/google-adk.md) | `@google/adk` | `google_adk_spawn`, `google_adk_status`, `google_adk_cancel` |
| [`@omp-provider-capabilities/copilot`](packages/copilot.md) | `@microsoft/copilot-sdk` | `copilot_spawn`, `copilot_status`, `copilot_cancel` |
| [`@omp-provider-capabilities/muse-code-harness`](packages/muse-code-harness.md) | `@muse-code/sdk` (MSP) | `muse_code_spawn`, `muse_code_status`, `muse_code_cancel` |
| [`@omp-provider-capabilities/opencode-harness`](packages/opencode-harness.md) | `@opencode/sdk` | `opencode_spawn`, `opencode_status`, `opencode_cancel` |
| [`@omp-provider-capabilities/grok-build`](packages/grok-build.md) | 共通 ACP クライアント | `grok_build_spawn`, `grok_build_status`, `grok_build_cancel` |
| [`@omp-provider-capabilities/dsh`](packages/dsh.md) | 共通 ACP クライアント | `dsh_spawn`, `dsh_status`, `dsh_cancel` |
| [`@omp-provider-capabilities/kimi-code`](packages/kimi-code.md) | 共通 ACP クライアント | `kimi_code_spawn`, `kimi_code_status`, `kimi_code_cancel` |
| [`@omp-provider-capabilities/kiro-harness`](packages/kiro-harness.md) | 共通 ACP クライアント | `kiro_spawn`, `kiro_status`, `kiro_cancel` |
| [`@omp-provider-capabilities/kilo-code`](packages/kilo-code.md) | 共通 ACP クライアント | `kilo_code_spawn`, `kilo_code_status`, `kilo_code_cancel` |
| [`@omp-provider-capabilities/mistral-vibe`](packages/mistral-vibe.md) | `vibe-acp` (Mistral Vibe) | `mistral_vibe_spawn`, `mistral_vibe_status`, `mistral_vibe_cancel` |

Antigravity は OMPv1 がネイティブで対応しているため、ここにはパッケージがありません。

## OMPv1 へのインストール

各パッケージは独立した OMPv1 拡張機能です。必要なものだけをインストールしてください。

```bash
# プロバイダーパッケージをインストール（バッチ API + サーバー側ツール）
omp plugin install @omp-provider-capabilities/anthropic

# ハーネスアダプターをインストール（独立したパッケージ）
omp plugin install @omp-provider-capabilities/claude-code

# GitHub のマーケットプレイスカタログからインストール
omp plugin marketplace add blyzer/omp-provider-capabilities
omp plugin install anthropic@omp-provider-capabilities

# ローカルのチェックアウトをリンク
omp plugin link /path/to/omp-provider-capabilities/packages/anthropic

# ローカル開発用に、インストール可能な全パッケージのシンボリックリンクを作成
bash scripts/install.sh user

# ソースから読み込む（その回の起動のみ）
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

`core` と `harness` は**ライブラリ**です（拡張機能のファクトリー関数はありません）。これらに依存するプロバイダーパッケージやアダプターパッケージをインストールしてください。

### OMPv1 が拡張機能を検出する仕組み

OMPv1 は拡張機能ディレクトリで次のものを探します。
1. `omp.extensions` マニフェストを含む `package.json` → 宣言されたエントリを使用
2. `index.ts` または `index.js` → エントリポイントとして読み込み

`packages/` 内の各パッケージは独立した拡張機能で、OMP が個別に読み込みます。

### インストールの確認

インストール後、拡張機能が読み込まれたことを確認します。

```
/extensions
```

`omp-provider-capabilities` のパッケージが表示されれば成功です。

## システム要件

- **OMPv1** — この拡張機能は OMPv1 の拡張機能ランタイム内で動作します
- **Node.js 20+** または **Bun** — 開発とビルドに使用します
- **TypeScript 5.6+** — 型チェックに使用します

## 主な機能

### バッチ実行

プロバイダーのバッチ API に対して、リクエストの送信、ポーリング、結果の取得を行います（コストを最大 50% 削減）。

| プロバイダー | パッケージ | 割引 | プロトコル |
|---|---|---|---|
| Anthropic | `anthropic` | 50% | Message Batches API |
| OpenAI | `openai` | 50% | Batch API |
| xAI | `xai` | 20% | JSONL ファイル、xAI バッチ API |
| OpenRouter | `openrouter` | 通常 50% | インラインリクエスト、OpenRouter バッチ API |
| Qwen | `qwen` | 50% | OpenAI 互換バッチ |
| Together AI | `together` | チャットモデルは割引なし | JSONL ファイル、Together バッチ API |
| Mistral | `mistral` | 50% | JSONL ファイル、バッチジョブ API |
| Cloudflare | `cloudflare` | 該当なし | キュー方式の非同期処理 |

各パッケージは 2 つのツールを登録します。

- `<provider>_batch_submit` はリクエストを送信し、ジョブ ID を返します。Anthropic と xAI 以外のプロバイダーでは、1 つのバッチで実行できるモデルは 1 つです。
- `<provider>_batch_job` は `action` に `list`、`status`、`results`、`cancel` のいずれかを受け取ります。キャンセルされたバッチや期限切れのバッチでも、プロバイダーが返す場合は途中までの結果が残ります。OpenRouter は、OpenAI が実行したものを除き、キャンセルされたバッチの結果を返しません。

ジョブは、プロンプトと結果も含めて、作業ディレクトリの `.batch-store.json` に保存されます。このファイルはバージョン管理に含めないでください。

すべてのバッチクライアントは、`core` が提供する同じステートマシン、JSON による永続化、適格性の判定機能を共有しています。

### 開発元の SDK / ACP ハーネス

ハーネスアダプターは、**開発元の公式 SDK または ACP 対応 CLI** をラップします。OMPv1 のチャットプロバイダーを置き換えるものではありません。

| 開発元 | 公式インターフェース | ハーネスパッケージ |
|---|---|---|
| Anthropic | `@anthropic-ai/claude-agent-sdk` | `@omp-provider-capabilities/claude-code` |
| OpenAI Codex | `@openai/codex-sdk` | `@omp-provider-capabilities/codex` |
| Google ADK | `@google/adk` | `@omp-provider-capabilities/google-adk` |
| Microsoft | `@microsoft/copilot-sdk` | `@omp-provider-capabilities/copilot` |
| Meta Muse | `@muse-code/sdk` | `@omp-provider-capabilities/muse-code-harness` |
| OpenCode | `@opencode/sdk` | `@omp-provider-capabilities/opencode-harness` |
| xAI / DeepSeek / Kimi / Kiro / Kilo / Mistral Vibe | 開発元の ACP 対応 CLI | `grok-build`, `dsh`, `kimi-code`, `kiro-harness`, `kilo-code`, `mistral-vibe` |
| Google Antigravity | **OMPv1 ネイティブ**（このリポジトリには含まれません） | — |

インポートする SDK はオプションの peer dependency です。ただし `@google/adk` は、そのパッケージと一緒にインストールされます。オプションの SDK は `~/.omp/plugins` で `npm install` を実行してインストールしてください。

### ACP プロトコルアダプター

`harness` パッケージは、共通の ACP（Agent Client Protocol）クライアントを提供します。ACP ベースのハーネスは、それぞれ独立したパッケージです。

| ハーネスパッケージ | コマンド | プロトコル |
|---|---|---|
| `@omp-provider-capabilities/grok-build` | `grok agent stdio` | ACP (stdio) |
| `@omp-provider-capabilities/dsh` | `dsh acp` | ACP (stdio) |
| `@omp-provider-capabilities/kimi-code` | `kimi acp` | ACP (stdio) |
| `@omp-provider-capabilities/kiro-harness` | `kiro-cli acp` | ACP (stdio) |
| `@omp-provider-capabilities/kilo-code` | `kilo acp` | ACP (stdio) |
| `@omp-provider-capabilities/mistral-vibe` | `vibe-acp` | ACP (stdio) |

ACP には有効な stdio 接続が必要です。IDE やツールとの連携を想定したもので、OMP から独立した実行には向きません。代わりに使えるヘッドレスモードについては、[`harness` のページ](packages/harness.md)を参照してください。

### 公式 MCP SDK

`core` パッケージは公式の `@modelcontextprotocol/sdk`（v1.32.2）を使用しています。stdio、SSE、HTTP の各トランスポートに対応し、Zod で型安全性を確保しています。

### 設定の自動検出

ほとんどのパッケージは `package.json` で `omp.settings` を宣言しており、OMPv1 のプラグイン設定 UI（⌘,）に設定項目が自動で表示されます。スラッシュコマンドやパッケージをまたぐ設定のために、core の `settings-registry.ts` を使ってコードからアクセスすることもできます。`*.enabled` を `false` にすると、次に OMP を起動したときから対象のツールが使えなくなります。優先順位は高い順に、環境変数 `OMP_PROVIDER_CAPABILITIES_<PACKAGE>_<SETTING>`、プロジェクトの `.omp/plugin-overrides.json`、OMP のプラグイン設定、`config.yml` の `ompProviderCapabilities.<package>` です。`ompProviderCapabilities` の直下に `batch.enabled` や `harness.enabled` を置くと、その種類のパッケージをまとめて無効にできます。`anonymous.<name>.enabled` はこの UI に表示されないため、`config.yml` または環境変数で設定してください。

### 自分のコードで使うエージェントループ

プロバイダーパッケージは、ツール呼び出しを伴うマルチターンのループを実行する `DeepSeekAgentSDK` などのクラスをエクスポートしています。ツール呼び出し、その結果、推論（reasoning）の内容は、プロバイダー独自の形式で送り返されます。`result.history` は次の実行に渡すことができ、別のプロバイダーにも引き継げます。Kiro、Junie、Devin には公開のチャット API がないため、これらのプロバイダーのクラスは、利用できない旨のエラーを返します。

## プロバイダー対応状況

| プロバイダー | プロバイダーパッケージ | バッチ | サーバー側ツール | Agent SDK | ハーネスパッケージ |
|---|---|---|---|---|---|
| Anthropic | `anthropic` | ✓ | Advisor Tool、Tool Search、Programmatic Tools（Watchdog = OMP ネイティブ） | ハーネス | `claude-code` |
| OpenAI | `openai` | ✓ | Code Interpreter / File Search | ハーネス | `codex` |
| xAI | `xai` | ✓ | エージェント型（検索以外） | ハーネス | `grok-build` |
| OpenRouter | `openrouter` | ✓ | バッチ中心 | — | — |
| Qwen | `qwen` | ✓ | — | — | — |
| Together AI | `together` | ✓ | — | — | — |
| Mistral | `mistral` | ✓ | Agents API | — | — |
| Cloudflare | `cloudflare` | ✓ 非同期 | — | — | — |
| Microsoft | — | — | — | ハーネス | `copilot` |
| Meta Muse | — | — | — | ハーネス | `muse-code-harness` |
| OpenCode | — | — | — | ハーネス | `opencode-harness` |
| DeepSeek DSH | — | — | — | ACP | `dsh` |
| Kimi Code | — | — | — | ACP | `kimi-code` |
| Kiro | — | — | — | ACP | `kiro-harness` |
| Kilo Code | — | — | — | ACP | `kilo-code` |
| Mistral Vibe | — | — | — | ACP (`vibe-acp`) | `mistral-vibe` |
| Google ADK | — | — | — | ハーネス | `google-adk` |
| Google Antigravity | — | — | — | **OMP ネイティブ** | — |

## テスト

```bash
bun install
bun test
```

テスト（`bun test`）の実行に、実際の API 認証情報は必要ありません。

| テストファイル | 対象 |
|---|---|
| `packages/core/tests/*.test.ts` | バッチのステートマシン、永続化、適格性、機能 |
| `packages/harness/tests/harness.test.ts` | ドライバーの規約、型、セッションマネージャー |
| `packages/harness/tests/protocol/acp.test.ts` | ACP プロトコルクライアント、JSON-RPC トランスポート |
| `packages/claude-code/tests/*.test.ts` | Claude Code ハーネスアダプター |
| `packages/codex/tests/*.test.ts` | Codex ハーネス（`@openai/codex-sdk`） |
| `packages/google-adk/tests/*.test.ts` | Google ADK ハーネス |
| `tests/agent-loops.test.ts` | HTTP を直接呼び出すエージェントが送り返すツール呼び出しと結果 |
| `tests/anonymous-providers*.test.ts` | アカウント不要のオプトイン方式プロバイダー |
| `packages/muse-code-harness/tests/*.test.ts` | Muse Code ハーネスアダプター |
| `packages/grok-build/tests/*.test.ts` | Grok Build ACP アダプター |
| `packages/copilot/tests/*.test.ts` | Copilot ハーネスアダプター |

## ドキュメント

- [機能マトリックス（英語）](../../research/provider-capabilities/CAPABILITY_MATRIX.md) — プロバイダーの機能の詳細な分析
- [モジュラーアーキテクチャ（英語）](../../research/provider-capabilities/MODULAR_ARCHITECTURE.md) — パッケージの構成と設計
- [インストールガイド](INSTALLATION.md) — 詳しいインストール手順
- [多言語ドキュメント](../README.md) — スペイン語（es、es-do）、ポルトガル語（pt、pt-br）、中国語（zh）、日本語（ja）、韓国語（ko）、ドイツ語（de）、トルコ語（tr）の翻訳。パッケージの[メッセージも自分の言語で表示](INSTALLATION.md#言語)できます。使いたい言語がない場合は、[リクエストしてください](https://github.com/blyzer/omp-provider-capabilities/issues/new?template=language_request.yml)

## コントリビュート

[CONTRIBUTING.md](../../../CONTRIBUTING.md)（英語）をご覧ください。セキュリティの問題は issue ではなく、[非公開で報告](../../../SECURITY.md)してください。

## ライセンス

[MIT](../../../LICENSE)
