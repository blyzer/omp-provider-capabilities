# @omp-provider-capabilities/google

Gemini のモデル用のエージェントループです。自分のコードにインポートして使います。OMP ツールの登録や、チャットへのモデルの追加は行いません。このプロバイダーは OMPv1 がすでにネイティブで備えています。マーケットプレイスには掲載されておらず、`scripts/install.sh` でもインストールされません。

## エクスポートする内容

- **`GoogleAgentSDK`**: 独自のツールを使って、マルチターンのエージェントループを実行します。デフォルトのモデルは `gemini-flash-latest` です。
- `GOOGLE_PROVIDER_ID`: プロバイダーの識別子です。

```typescript
import { GoogleAgentSDK } from "@omp-provider-capabilities/google";

const agent = new GoogleAgentSDK(apiKey);
const result = await agent.run("こんにちは", { model: "gemini-flash-latest" });
console.log(result.error ?? result.output);
```

`result.history` には会話が格納されています。次の実行に渡すことができ、別のプロバイダーにも引き継げます。

## インストール

```sh
omp plugin install @omp-provider-capabilities/google
```

## 設定

API キーはクラスのコンストラクターに渡します。環境変数は読み取りません。常にこのキーで Gemini の HTTP API を呼び出します。`@google/adk` は使わず、オプションの依存関係も必要ありません。

## 関連パッケージ

- Google ADK を使って OMP からバックグラウンドで Gemini に問い合わせるには、[google-adk](google-adk.md) を使ってください。
- Google Antigravity は OMPv1 がネイティブで対応しています。

## 関連情報

- [パッケージの README（英語）](../../../../packages/google/README.md)
- [日本語の目次](../INDEX.md)
