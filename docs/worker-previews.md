# Workers Previews

初期設定が済むと、このリポジトリ内のブランチから `main` に出した PR に、Brewlog と Cafelog の Preview URL が付きます。どちらも Preview 名は `pr-<PR 番号>` です。コミットを追加しても URL は同じで、PR を閉じると両方の Preview を削除します。

ドラフトはレビュー可能になってからデプロイします。フォークと Dependabot の PR は Preview の対象外です。

## 初期設定

### Supabase

Brewlog と Cafelog が使う検証専用の PostgreSQL を用意します。接続先を確認し、検証するコードをチェックアウトした状態で `DATABASE_URL` を設定して、ルートから `pnpm db:migrate` を実行します。PR のワークフローからマイグレーションは実行しません。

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
