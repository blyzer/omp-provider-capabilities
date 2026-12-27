# @omp-provider-capabilities/kilo

60 以上のプロバイダーの 500 以上のモデルをまとめた、Kilo ゲートウェイ用のエージェントループです。自分のコードにインポートして使います。OMP ツールの登録や、チャットへのモデルの追加は行いません。このプロバイダーは OMPv1 がすでにネイティブで備えています。マーケットプレイスには掲載されておらず、`scripts/install.sh` でもインストールされません。

## エクスポートする内容

- **`KiloAgentSDK`**: 独自のツールを使って、マルチターンのエージェントループを実行します。デフォルトのモデルは `kilo-auto/efficient` です。
- `KILO_PROVIDER_ID`: プロバイダーの識別子です。

```typescript
import { KiloAgentSDK } from "@omp-provider-capabilities/kilo";

const agent = new KiloAgentSDK(apiKey);
const result = await agent.run("こんにちは", { model: "kilo-auto/efficient" });
console.log(result.error ?? result.output);
```

`result.history` には会話が格納されています。次の実行に渡すことができ、別のプロバイダーにも引き継げます。

## インストール

```sh
omp plugin install @omp-provider-capabilities/kilo
```

## 設定

API キーはクラスのコンストラクターに渡します。環境変数は読み取りません。

## 関連パッケージ

- Kilo Code を外部エージェントとして使うには、[kilo-code](kilo-code.md) をインストールしてください。
- Kilo の無料モデルをアカウントなしで使うには、[anonymous-providers](anonymous-providers.md) を参照してください。

## 関連情報

- [パッケージの README（英語）](../../../../packages/kilo/README.md)
- [日本語の目次](../INDEX.md)
