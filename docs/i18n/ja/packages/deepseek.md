# @omp-provider-capabilities/deepseek

DeepSeek のモデル用のエージェントループです。自分のコードにインポートして使います。OMP ツールの登録や、チャットへのモデルの追加は行いません。このプロバイダーは OMPv1 がすでにネイティブで備えています。マーケットプレイスには掲載されておらず、`scripts/install.sh` でもインストールされません。

## エクスポートする内容

- **`DeepSeekAgentSDK`**: 独自のツールを使って、マルチターンのエージェントループを実行します。デフォルトのモデルは `deepseek-v4-pro` です。
- `DEEPSEEK_PROVIDER_ID`: プロバイダーの識別子です。

```typescript
import { DeepSeekAgentSDK } from "@omp-provider-capabilities/deepseek";

const agent = new DeepSeekAgentSDK(apiKey);
const result = await agent.run("こんにちは", { model: "deepseek-v4-pro" });
console.log(result.error ?? result.output);
```

`result.history` には会話が格納されています。次の実行に渡すことができ、別のプロバイダーにも引き継げます。

## インストール

```sh
omp plugin install @omp-provider-capabilities/deepseek
```

## 設定

API キーはクラスのコンストラクターに渡します。環境変数は読み取りません。

## 関連パッケージ

- DeepSeek Harness を外部エージェントとして使うには、[dsh](dsh.md) をインストールしてください。

別のプロバイダーで始めた会話をツール付きで続ける場合、このクラスは推論（reasoning）を無効にします。DeepSeek は、自身の推論内容を含まない過去のターンを拒否するためです。

## 関連情報

- [パッケージの README（英語）](../../../../packages/deepseek/README.md)
- [日本語の目次](../INDEX.md)
