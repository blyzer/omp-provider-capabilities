# @omp-provider-capabilities/kimi

Kimi のモデル用のエージェントループです。自分のコードにインポートして使います。OMP ツールの登録や、チャットへのモデルの追加は行いません。このプロバイダーは OMPv1 がすでにネイティブで備えています。マーケットプレイスには掲載されておらず、`scripts/install.sh` でもインストールされません。

## エクスポートする内容

- **`KimiAgentSDK`**: 独自のツールを使って、マルチターンのエージェントループを実行します。デフォルトのモデルは `kimi-k3.1-pro` です。
- `KIMI_PROVIDER_ID`: プロバイダーの識別子です。

```typescript
import { KimiAgentSDK } from "@omp-provider-capabilities/kimi";

const agent = new KimiAgentSDK(apiKey);
const result = await agent.run("こんにちは", { model: "kimi-k3.1-pro" });
console.log(result.error ?? result.output);
```

`result.history` には会話が格納されています。次の実行に渡すことができ、別のプロバイダーにも引き継げます。

## インストール

```sh
omp plugin install @omp-provider-capabilities/kimi
```

## 設定

API キーはクラスのコンストラクターに渡します。環境変数は読み取りません。

## 関連パッケージ

- Kimi Code を外部エージェントとして使うには、[kimi-code](kimi-code.md) をインストールしてください。

## 関連情報

- [パッケージの README（英語）](../../../../packages/kimi/README.md)
- [日本語の目次](../INDEX.md)
