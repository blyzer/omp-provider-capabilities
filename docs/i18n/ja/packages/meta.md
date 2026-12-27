# @omp-provider-capabilities/meta

Meta の Muse モデル（Spark、Wonder、Ember）用のエージェントループです。自分のコードにインポートして使います。OMP ツールの登録や、チャットへのモデルの追加は行いません。このプロバイダーは OMPv1 がすでにネイティブで備えています。マーケットプレイスには掲載されておらず、`scripts/install.sh` でもインストールされません。

## エクスポートする内容

- **`MetaAgentSDK`**: 独自のツールを使って、マルチターンのエージェントループを実行します。デフォルトのモデルは `muse-spark-1.3` です。
- `META_PROVIDER_ID`: プロバイダーの識別子です。

```typescript
import { MetaAgentSDK } from "@omp-provider-capabilities/meta";

const agent = new MetaAgentSDK(apiKey);
const result = await agent.run("こんにちは", { model: "muse-spark-1.3" });
console.log(result.error ?? result.output);
```

`result.history` には会話が格納されています。次の実行に渡すことができ、別のプロバイダーにも引き継げます。

## インストール

```sh
omp plugin install @omp-provider-capabilities/meta
```

## 設定

API キーはクラスのコンストラクターに渡します。環境変数は読み取りません。

## 関連パッケージ

- Muse Code を外部エージェントとして使うには、[muse-code-harness](muse-code-harness.md) をインストールしてください。

## 関連情報

- [パッケージの README（英語）](../../../../packages/meta/README.md)
- [日本語の目次](../INDEX.md)
