# @omp-provider-capabilities/devin

自分のコードにインポートして使う Devin 用のパッケージです。OMP ツールの登録や、チャットへのモデルの追加は行いません。このプロバイダーは OMPv1 がすでにネイティブで備えています。マーケットプレイスには掲載されておらず、`scripts/install.sh` でもインストールされません。

## エクスポートする内容

- **`DevinAgentSDK`**: 共通の `AgentSDK` インターフェースを実装していますが、Devin には公開のチャット API がありません。そのため、`isAvailable()` は `false` を返し、`run()` は何も送信せずに、その旨を説明するエラーを返します。
- `DEVIN_PROVIDER_ID`: プロバイダーの識別子です。

## インストール

```sh
omp plugin install @omp-provider-capabilities/devin
```

## 設定

キーも環境変数も必要ありません。

## 代わりに使うもの

OMPv1 に組み込まれている Devin プロバイダーを使ってください。SWE モデルを利用できます。

## 関連情報

- [パッケージの README（英語）](../../../../packages/devin/README.md)
- [日本語の目次](../INDEX.md)
