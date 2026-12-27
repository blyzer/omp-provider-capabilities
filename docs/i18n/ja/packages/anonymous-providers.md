# @omp-provider-capabilities/anonymous-providers

アカウント不要のモデルプロバイダーを、`registerProvider` で OMPv1 に追加します。プロキシは使わず、認証情報も保存しません。**どのプロバイダーも、有効にするまでは無効です**。

## インストール

```sh
omp plugin install @omp-provider-capabilities/anonymous-providers
```

マーケットプレイスには掲載されておらず、`scripts/install.sh` でもインストールされません。名前を指定してインストールする必要があります。

## プロバイダーを有効にする

`~/.omp/agent/config.yml` で、`anonymous.<name>.enabled` に真偽値の `true` を設定します。

```yaml
# ~/.omp/agent/config.yml
ompProviderCapabilities:
  anonymous:
    kilo:
      enabled: true
```

環境変数でも設定できます。

```sh
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_KILO_ENABLED=true     # Kilo の無料モデル
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_AIHORDE_ENABLED=true  # AI Horde
```

文字列の `"yes"` も含め、それ以外の値では無効のままです。変更は、次に OMP を起動したときに反映されます。有効なプロバイダーのプライバシーに関する通知は、OMP の起動後、最初のセッションの開始時に表示されます。

OMP 19.0.1 の `omp --model kilo-anon/<id>` では、末尾が `:free` のものなど、コロンを含む ID が見つかりません。このオプションでは `kilo-anon/kilo-auto/free` を使うか、セッション内で `/model` を使ってモデルを選んでください。

## プロバイダー

| プロバイダー | OMP での名前 | モデル | プライバシー | 制限 |
|---|---|---|---|---|
| Kilo Gateway の無料モデル | `kilo-anon` | モデル一覧で `isFree: true` とされ、テキストを生成するもののみ | Kilo はリクエストを記録し、学習に使用することがあります | IP アドレスごとに回数制限あり（具体的な数値は非公開）。無料モデルの顔ぶれは数時間単位で変わります |
| AI Horde | `aihorde-anon` | コンテキストが 16,000 トークン以上のテキストモデル | プロンプトはボランティアのマシンに送られます。プロンプトと IP アドレスが収集されます | キューの優先度は最低。利用できるマシンは変動します |
| LLM7 | `llm7-anon` | なし | 未確認 | **ブロック中**: 匿名アクセスの条件に関する公式の文書が見つかりませんでした |

## 有効にする前に

- **機密のコードやデータは送信しないでください**。
- **Kilo**: [利用規約](https://kilo.ai/terms)により、ソースコードを含む送信内容を Kilo がサービスの改善に使用できます。Kilo が提供する NVIDIA の無料モデルは試用専用であり、個人データや機密データを送信してはいけません。
- **AI Horde**: [利用規約](https://aihorde.net/terms)と[プライバシーポリシー](https://aihorde.net/privacy)を読んでください。暗号通貨に関連する利用と、警察組織の利益になる利用は禁止されています。また、利用者は 13 歳を超えている必要があります。

## 保証すること

- **無料から有料に切り替わることはありません**: モデル一覧で無料と明示されているモデルだけを登録します。
- **カタログが気付かないうちに空になることはありません**: サーバーに障害が起きた場合や無効な応答が返された場合はエラーを報告し、OMPv1 はキャッシュ済みの一覧を 24 時間保持します。
- **既存の設定を上書きしません**: 名前または接続先がすでに `models.yml` にあるプロバイダーはスキップします。
- **HTTPS のみ**: テスト用のループバックアドレスだけは例外です。

## 関連情報

- [パッケージの README（英語）](../../../../packages/anonymous-providers/README.md)
- [日本語の目次](../INDEX.md)
