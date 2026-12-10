# Workers Previews

初期設定が済むと、このリポジトリ内のブランチから `main` に出した PR に、Brewlog と Cafelog の Preview URL が付きます。どちらも Preview 名は `pr-<PR 番号>` です。コミットを追加しても URL は同じで、PR を閉じると両方の Preview を削除します。

ドラフトはレビュー可能になってからデプロイします。フォークと Dependabot の PR は Preview の対象外です。

## 初期設定

### Supabase

Brewlog と Cafelog が使う検証専用の PostgreSQL を用意します。接続先を確認し、検証するコードをチェックアウトした状態で `DATABASE_URL` を設定して、ルートから `pnpm db:migrate` を実行します。PR のワークフローからマイグレーションは実行しません。

検証データを投入する場合は、[検証データを入れ替える](#検証データを入れ替える)の手順に進みます。

### Cloudflare

1. 対象アカウントで `workers.dev` のサブドメインを設定し、`brewlog` と `cafelog` の **Domains → Worker URL → Preview** を有効にします。Preview URL は既定で公開されます。閲覧者を限定する場合は Cloudflare Access を設定し、LINE 内ブラウザでのログインも確認してください。[Preview URL の設定](https://developers.cloudflare.com/workers/previews/custom-domains/)
2. Cafelog の画像用に非公開の R2 バケット `cafelog-images-preview` を用意します。名前が異なる場合は Cafelog の `wrangler.jsonc` で `previews.r2_buckets` のバケット名を合わせてください。
3. 各 Worker の **Settings → Variables and secrets → Previews Base** に、下表の検証用 secret を登録します。Base の変更は新規 Preview から反映されます。作成済みの Preview に反映するには、対象アプリのディレクトリで `pnpm exec wrangler preview secret put <名前> --name pr-<PR 番号>` を実行します。[Previews の secret](https://developers.cloudflare.com/workers/previews/configuration/#secrets)

| Secret | 値 |
| --- | --- |
| `DATABASE_URL` | 検証用 PostgreSQL の接続 URL。店舗データを共有するため両 Worker に同じ値を設定 |
| `LINE_CHANNEL_ID` | 各検証用 LIFF が属する LINE Login チャネルの ID |
| `ALLOWED_LINE_USER_IDS` | 各チャネルで検証するユーザーの ID をカンマ区切りで指定 |

### LINE Developers Console

検証用の LINE Login チャネルに各アプリ用の LIFF を登録し、`openid` スコープを有効にします。開発中のチャネルで試す場合は、検証者をチャネルのメンバーに追加してください。[LIFF アプリの登録](https://developers.line.biz/ja/docs/liff/registering-liff-apps/)

### GitHub

1. **Settings → Environments** に `worker-previews` を作成します。
2. Environment secrets に `CLOUDFLARE_ACCOUNT_ID` と `CLOUDFLARE_API_TOKEN` を登録します。トークンには対象アカウントの `Workers Scripts:Edit` が必要です。この権限は対象アカウント内の Worker に及ぶため、本番と権限を分ける場合は Preview 専用アカウントを使ってください。[Cloudflare の GitHub Actions 設定例](https://developers.cloudflare.com/workers/previews/examples/#github-actions)
3. Environment variables に `BREWLOG_PREVIEW_LIFF_ID` と `CAFELOG_PREVIEW_LIFF_ID` を登録します。それぞれ検証用 LIFF の ID を指定します。
4. 設定後、リポジトリ変数 `WORKER_PREVIEWS_ENABLED` を `true` にします。すでに開いている PR は **Actions** から対象の **Worker Previews** を再実行するか、新しいコミットを push してください。

## PR での確認

PR のコメントに出る URL を、対応する検証用 LIFF の **Endpoint URL** に設定します。LINE で検証用 LIFF URL を開き、ログインと一覧表示を確認します。各アプリでテスト用の記録を保存し、Cafelog では写真の保存と再表示も確認してください。[LIFF の初期化とエンドポイント URL](https://developers.line.biz/ja/docs/liff/developing-liff-apps/)

検証用 LIFF を使い回す場合、エンドポイントは同時に一つの PR を指します。並行してログインを検証する場合は LIFF を分け、それぞれの LIFF ID でビルドしてください。既定では PR 間で検証用 DB と R2 バケットを共有します。互換性のない DB 変更を確認する場合は、対象の Preview に別の検証用 DB を割り当ててください。

## 検証データを入れ替える

この操作を実行すると、接続先の Brewlog、Cafelog、共通店舗のデータがすべて入れ替わります。同じ検証 DB を使うほかの PR にも反映されます。途中で失敗した場合は、削除と投入がまとめて取り消されます。

1. 初回だけ、検証用 Supabase プロジェクトの SQL Editor で `CREATE SCHEMA IF NOT EXISTS coffeelog_preview_seed;` を実行します。このスキーマがある DB だけが投入先になります。
2. マイグレーションを適用したあと、次の環境変数を設定し、リポジトリのルートで `pnpm db:seed:preview` を実行します。

   | 環境変数 | 値 |
   | --- | --- |
   | `PREVIEW_DATABASE_URL` | 検証用 PostgreSQL の接続 URL |
   | `PREVIEW_BREWLOG_LINE_USER_ID` | Brewlog の検証用 LIFF でログインするユーザーの ID |
   | `PREVIEW_CAFELOG_LINE_USER_ID` | Cafelog の検証用 LIFF でログインするユーザーの ID |

   LINE ユーザー ID は各 Worker の検証用 `ALLOWED_LINE_USER_IDS` に含めます。自分の ID は、LINE Developers Console のチャネル基本設定にある「あなたのユーザーID」で確認できます。同じ LINE プロバイダーに属するチャネルで同じアカウントを使う場合は、両方に同じ ID を指定できます。[LINE ユーザー ID の確認方法](https://developers.line.biz/ja/docs/messaging-api/getting-user-ids/)

3. Cafelog の写真を確認する場合は、[検証用 JPEG](../packages/database/db/preview-seed/images/) を R2 の `cafelog-images-preview` バケットにアップロードします。キーは `preview-seed/hot.jpg` と `preview-seed/iced.jpg` です。投入コマンドが入れ替えるのは DB のデータです。検証中にアップロードしたファイルは R2 に残り、写真付きのサンプルを削除した場合は JPEG の再アップロードが必要です。

[検証データの SQL](../packages/database/db/preview-seed/data.sql) には、同名で都道府県が異なる店舗、両アプリから履歴を確認できる店舗、豆の版違いとアーカイブ、ホット・アイスの抽出記録、写真やリンク付きの訪問記録を収録しています。別世帯・別ユーザーの記録は、検証者の一覧に表示されないことを確認するためのデータです。
