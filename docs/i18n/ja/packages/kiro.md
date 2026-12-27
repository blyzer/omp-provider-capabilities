# @omp-provider-capabilities/kiro

自分のコードにインポートして使う Kiro 用のパッケージです。OMP ツールの登録や、チャットへのモデルの追加は行いません。このプロバイダーは OMPv1 がすでにネイティブで備えています。マーケットプレイスには掲載されておらず、`scripts/install.sh` でもインストールされません。

## エクスポートする内容

- **`KiroAgentSDK`**: 共通の `AgentSDK` インターフェースを実装していますが、Kiro には公開のチャット API がありません。そのため、`isAvailable()` は `false` を返し、`run()` は何も送信せずに、その旨を説明するエラーを返します。
- `KIRO_PROVIDER_ID`: プロバイダーの識別子です。

## インストール

```sh
omp plugin install @omp-provider-capabilities/kiro
```

## 設定

キーも環境変数も必要ありません。

## 代わりに使うもの

- チャットには、OMPv1 に組み込まれている Kiro プロバイダーを使ってください。
- Kiro を外部エージェントとして使うには、[kiro-harness](kiro-harness.md) をインストールしてください。

## 関連情報

- [パッケージの README（英語）](../../../../packages/kiro/README.md)
- [日本語の目次](../INDEX.md)
