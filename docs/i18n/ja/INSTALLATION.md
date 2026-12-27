# インストールガイド

この拡張機能には、用途に応じて **4 つのインストール方法**があります。

## クイックスタート

ローカルのチェックアウトから始める、最も手早い方法です。

```bash
cd /path/to/omp-provider-capabilities
bash scripts/install.sh user
```

**20 個の推奨拡張機能パッケージ**（バッチ対応プロバイダー + 開発元のハーネス）のシンボリックリンクを、OMPv1 が自動検出する `~/.omp/agent/extensions/` に作成します。

`core` と `harness` は**ライブラリ**です。インポート専用のパッケージ（`google`、`deepseek`、`kimi` など）は、OMPv1 がすでにそれらのプロバイダーに対応しているため、スクリプトの対象外です。`anonymous-providers` も対象外で、名前を指定してインストールします。Antigravity は OMPv1 がネイティブで対応しているため、ここにはパッケージがありません。

---

## 方法 1: OMP マーケットプレイス

このリポジトリには、OMP マーケットプレイスのカタログが `.omp-plugin/marketplace.json` に含まれています。

```bash
# このリポジトリをマーケットプレイスとして追加
omp plugin marketplace add blyzer/omp-provider-capabilities

# 利用できるプラグインを表示
omp plugin discover omp-provider-capabilities

# プロバイダーまたはハーネスアダプターをインストール
omp plugin install anthropic@omp-provider-capabilities
omp plugin install claude-code@omp-provider-capabilities
```

### マーケットプレイスで利用できるプラグイン

推奨プラグイン（バッチ対応プロバイダーと、`mistral-vibe` を含む開発元のハーネス）のみを掲載しています。インポート専用のパッケージと `anonymous-providers` は npm にはありますが、このカタログには含まれません。

| プラグイン | 説明 |
|---|---|
| `anthropic@…` … `cloudflare@…` | バッチまたは独自のホスト型ツールを備えたプロバイダー |
| `claude-code@…` `codex@…` `copilot@…` `google-adk@…` `muse-code-harness@…` `opencode-harness@…` | 公式 SDK を使うハーネスアダプター |
| `grok-build@…` `dsh@…` `kimi-code@…` `kiro-harness@…` `kilo-code@…` `mistral-vibe@…` | ACP ハーネスアダプター |

---

## 方法 2: npm + omppackages.com（一般公開する場合に推奨）

各パッケージは npm に公開されています。npm に公開されたパッケージは、約 30 分以内に OMP の公式プラグインカタログである [omppackages.com](https://omppackages.com) に自動で掲載されます。カタログは、キーワード `omp-package`、`omp-plugin`、`omp-extension`、`oh-my-pi` のいずれかを持つパッケージを npm から取得します。

### npm への公開

```bash
# ドライラン: 公開される内容を確認
bash scripts/publish.sh

# すべてのパッケージを公開
bash scripts/publish.sh publish

# 1 つのパッケージだけを公開
bash scripts/publish.sh publish anthropic
```

`NPM_TOKEN` が設定されていれば、`main` への push 時に CI（`.github/workflows/publish.yml`）からも公開されます。プルリクエストでは、同じワークフローがトークンなしのドライランとして実行されます。

### omppackages.com がパッケージを見つける仕組み

サイトは 30 分ごとに npm をスキャンし、OMP 関連のキーワードを持つパッケージを探します。このリポジトリの拡張機能パッケージには必要なキーワードが含まれているため、公開すれば自動で掲載されます。

omppackages.com でのパッケージのステータス:
- **Built for omp** — パッケージに OMP のキーワードがある
- **Works on omp** — 1 人以上のユーザーが動作を報告している
- **Broken on omp** — 動作するという報告より、動作しないという報告のほうが多い
- **Tested by omp packages** — カタログの自動テストに合格した

### npm または omppackages.com からのインストール

```bash
# OMP のプラグインマネージャーでインストール（npm から取得）
omp plugin install @omp-provider-capabilities/anthropic
omp plugin install @omp-provider-capabilities/claude-code

# または OMP のプラグインディレクトリに npm でインストール
cd ~/.omp/plugins
npm install @omp-provider-capabilities/anthropic @omp-provider-capabilities/claude-code
```

各**拡張機能**パッケージの `omp.extensions` マニフェストが、読み込むべき TypeScript ファイルを OMPv1 に伝えます。OMPv1 は Bun で `.ts` ファイルを直接読み込むため、コンパイルは不要です。

---

## 方法 3: シンボリックリンク（開発・ローカル利用）

```bash
# すべての拡張機能パッケージをユーザーディレクトリにインストール
bash scripts/install.sh user

# すべてをプロジェクトディレクトリにインストール
bash scripts/install.sh project

# 1 つのパッケージだけをインストール
bash scripts/install.sh anthropic user
bash scripts/install.sh claude-code user
```

### スクリプトの処理内容

1. `~/.omp/agent/extensions/@omp-provider-capabilities-anthropic` → `packages/anthropic/` へのシンボリックリンクを作成します
2. `~/.omp/agent/extensions/@omp-provider-capabilities-claude-code` → `packages/claude-code/` へのシンボリックリンクを作成します
3. ほかの**拡張機能**パッケージについても同様に作成します（`core` と `harness` は除く）

OMPv1 はこれらのディレクトリを検出し、`package.json` の `omp.extensions` フィールドを読み取って、拡張機能の TypeScript ファイルを直接読み込みます。

### インストールの確認

```bash
# OMP を起動して、読み込まれた拡張機能を確認
omp /extensions

# またはディレクトリを確認
ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-*
```

---

## 方法 4: ソースから一時的に読み込む

```bash
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
omp -e /path/to/omp-provider-capabilities/packages/claude-code/src/index.ts
```

---

## OMPv1 が拡張機能を読み込む仕組み

OMPv1 は **4 つの経路**で拡張機能を検出します。

| 優先順位 | 取得元 | 例 |
|---|---|---|
| 1 | 自動検出（ユーザー） | `~/.omp/agent/extensions/` |
| 2 | 自動検出（プロジェクト） | `<cwd>/.omp/extensions/` |
| 3 | インストール済みプラグイン | `~/.omp/plugins/node_modules/` |
| 4 | CLI フラグによる明示的な指定 | `omp -e /path/to/extension.ts` |

見つかったディレクトリごとに、OMPv1 は次の処理を行います。
1. `package.json` の `omp.extensions` 配列（旧形式では `pi.extensions`）を読み取ります
2. 各エントリを Bun で TypeScript モジュールとして読み込みます
3. エクスポートされたファクトリー関数を、`ExtensionAPI` を渡して呼び出します

**コンパイルは不要です**。Bun が実行時に TypeScript をネイティブで処理します。

---

## システム要件

### 必須
- **OMPv1** — インストール済みで動作すること（`omp --version`）
- **Node.js 20+** または **Bun** — TypeScript の実行に使用します

### 任意（ハーネスアダプター用）
- **ハーネスの CLI / SDK** — ハーネス本体の実行ファイルまたは peer SDK（Claude Code、Codex、`dsh`、`grok` など）

### ハーネスごとの要件

| ハーネスパッケージ | 必要なもの |
|---|---|
| `claude-code` | `@anthropic-ai/claude-agent-sdk` / Claude Code |
| `codex` | `@openai/codex-sdk` |
| `google-adk` | `GOOGLE_GENAI_API_KEY`（`@google/adk` は一緒にインストールされます） |
| `copilot` | `@microsoft/copilot-sdk` |
| `muse-code-harness` | `@muse-code/sdk`（+ `muse` CLI） |
| `opencode-harness` | `@opencode/sdk` |
| `grok-build` | `grok` CLI（ACP stdio） |
| `dsh` | `dsh` CLI（ACP stdio） |
| `kimi-code` | `kimi` CLI（ACP stdio） |
| `kiro-harness` | `kiro-cli`（ACP stdio） |
| `kilo-code` | `kilo` CLI（ACP stdio） |
| `mistral-vibe` | `vibe-acp`（Mistral Vibe ACP） |

開発元の SDK は、プラグインと同じ場所にインストールします。先に `cd ~/.omp/plugins` を実行し、続けて `npm install` を実行してください。`claude-code` には `ANTHROPIC_API_KEY` も必要です。CLI にサインインしているだけでは動作しません。

---

## 設定

### ユーザー単位の設定

```yaml
# ~/.omp/agent/config.yml
extensions:
  - ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic
  - ~/.omp/agent/extensions/@omp-provider-capabilities-claude-code
```

### プロジェクト単位の設定

```yaml
# .omp/config.yml
extensions:
  - ./extensions/@omp-provider-capabilities-anthropic
```

### CLI フラグ

```bash
omp -e /path/to/omp-provider-capabilities/packages/anthropic/src/index.ts
```

### 言語

パッケージのツール名、短いステータスメッセージ、通知を、自分の言語で表示できます。デフォルトは英語です。変更後は OMP を再起動してください。

```yaml
# ~/.omp/agent/config.yml
ompProviderCapabilities:
  ui:
    language: ja
```

`language` には `es`、`pt`、`pt-br`、`zh`、`ja`、`ko`、`de`、`tr` を指定できます。`auto` にすると、ターミナルの言語（`LC_ALL`、`LC_MESSAGES`、`LANG`）が使われます。環境変数 `OMP_PROVIDER_CAPABILITIES_UI_LANGUAGE` でも同じ設定ができます。OMP 自体の画面、設定項目の説明、モデルへの指示、バッチの結果、プロバイダーが返すエラーは英語のままです。

使いたい言語がない場合は、[リクエストしてください](https://github.com/blyzer/omp-provider-capabilities/issues/new?template=language_request.yml)。

---

## トラブルシューティング

### 拡張機能が読み込まれない

1. OMP が拡張機能を検出できているか確認します。
   ```bash
   omp /extensions
   ```
2. シンボリックリンクまたはパスが正しいか確認します。
   ```bash
   ls -la ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic/
   ```
3. `omp.extensions` マニフェストを確認します。
   ```bash
   cat ~/.omp/agent/extensions/@omp-provider-capabilities-anthropic/package.json | grep -A2 extensions
   ```
4. モジュールが `export default function (pi) { … }` をエクスポートしているか確認します。ライブラリの `core` と `harness` は、意図的にエクスポートしていません。

### TypeScript のエラー

OMPv1 は Bun で `.ts` ファイルを直接読み込みます。TypeScript のエラーが出る場合は、次の点を確認してください。
- peer dependency の `@oh-my-pi/pi-coding-agent` が、インストール済みの OMP によって満たされていること
- 拡張機能のファイルが関数をデフォルトエクスポートしていること

### ハーネスが見つからない

ハーネスアダプターは、PATH 上の CLI 実行ファイル（ACP アダプターの場合）またはオプションの peer SDK を確認します。次のコマンドで確認してください。
```bash
which claude  # Claude Code の場合
which codex   # Codex の場合
which dsh     # DSH の場合
```

---

## アンインストール

### マーケットプレイスのプラグイン
```bash
omp plugin uninstall anthropic@omp-provider-capabilities
omp plugin uninstall claude-code@omp-provider-capabilities
```

### npm パッケージ
```bash
cd ~/.omp/plugins
npm uninstall @omp-provider-capabilities/anthropic @omp-provider-capabilities/claude-code
```

### シンボリックリンクした拡張機能
```bash
rm -rf ~/.omp/agent/extensions/@omp-provider-capabilities-*
```
