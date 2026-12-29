# Workers Previews

初期設定が済むと、このリポジトリ内のブランチから `main` に出した PR に、Brewlog と Cafelog の Preview URL が付きます。どちらも Preview 名は `pr-<PR 番号>` です。コミットを追加しても URL は同じで、PR を閉じると両方の Preview を削除します。

Preview は通常の Web アプリとして起動し、LINEミニアプリ / LIFF ログインをスキップして固定の検証ユーザー（既定: `preview-user`）で動作します。認証は Cloudflare Access（`Previews only`）で保護するため、LINE Developers Console の検証用チャネル設定は不要です。

ドラフトはレビュー可能になってからデプロイします。フォークと Dependabot の PR は Preview の対象外です。

## 初期設定

### Supabase

Brewlog と Cafelog が使う検証専用の PostgreSQL を用意します。接続先を確認し、検証するコードをチェックアウトした状態で `DATABASE_URL` を設定して、ルートから `pnpm db:migrate` を実行します。PR のワークフローからマイグレーションは実行しません。

検証データを投入する場合は、[検証データを入れ替える](#検証データを入れ替える)の手順に進みます。

### Cloudflare

1. 対象アカウントで `workers.dev` のサブドメインを設定し、`brewlog` と `cafelog` の **Domains → Worker URL → Preview** を有効にします。[Preview URL の設定](https://developers.cloudflare.com/workers/previews/custom-domains/)
2. **Cloudflare Access（必須）** — Preview はアプリ内の LINE ログインをバイパスするため、必ず Cloudflare Access で閲覧者を制限します。Free プランは 50 ユーザーまで無料です。各 Worker の **Workers & Pages → `<Worker>` → Access → Protect this Worker behind Access → Previews only** を有効にするか、アカウント全体の **Workers & Pages → Protect all Workers → Previews only** を有効にし、許可するユーザーのみアクセスできるようポリシーを設定してください。[Cloudflare Access の設定](https://developers.cloudflare.com/workers/configuration/cloudflare-access/)
3. Cafelog の画像用に非公開の R2 バケット `cafelog-images-preview` を用意します。名前が異なる場合は Cafelog の `cloudflare.config.ts` で `ctx.isPreview` 分岐の R2 バケット名を合わせてください。
4. 各 Worker の **Settings → Variables and secrets → Previews Base** に、下表の検証用 secret を登録します。Base の変更は新規 Preview から反映されます。作成済みの Preview に反映するには、対象アプリのディレクトリで `pnpm exec cf previews deploy --preview-name pr-<PR 番号> --secrets-file <パス>` を実行するか（または `npx wrangler preview secret put <名前> --name pr-<PR 番号>`）、Dashboard から設定します。[Previews の secret](https://developers.cloudflare.com/workers/previews/configuration/#secrets)

| Secret | 値 |
| --- | --- |
| `DATABASE_URL` | 検証用 PostgreSQL の接続 URL。店舗データを共有するため両 Worker に同じ値を設定 |

`LINE_MINI_APP_CHANNEL_ID` と `ALLOWED_LINE_USER_IDS` は Previews Base に **設定しないでください**。誤設定による本番混入を防ぐ安全策として、Preview バイパス有効時にこれらの変数が設定されていると API は HTTP 500 で停止します。

Preview 用の `PREVIEW_AUTH_BYPASS` と `PREVIEW_USER_ID` は共通ヘルパー `packages/config/src/cloudflare.ts`（両アプリの `cloudflare.config.ts` が利用）の `ctx.isPreview` 分岐に定義済みのため、ダッシュボードでの手動登録は不要です。

### GitHub

1. Organization secrets または Repository secrets に `CLOUDFLARE_ACCOUNT_ID` と `CLOUDFLARE_API_TOKEN` を登録します。トークンには対象アカウントの `Workers Scripts:Edit` が必要です。この権限は対象アカウント内の Worker に及ぶため、本番と権限を分ける場合は Preview 専用アカウントを使ってください。[Cloudflare の GitHub Actions 設定例](https://developers.cloudflare.com/workers/previews/examples/#github-actions)
2. 設定後、リポジトリ変数 `WORKER_PREVIEWS_ENABLED` を `true` にします。すでに開いている PR は **Actions** から対象の **Worker Previews** を再実行するか、新しいコミットを push してください。

Preview 用 LIFF の変数は不要です。

## PR での確認

PR のコメントに出る Brewlog / Cafelog の Preview URL をブラウザで直接開きます。Cloudflare Access でサインインすると、そのまま固定の検証ユーザー（`preview-user`）で一覧表示・記録の作成・Cafelog の写真保存と再表示を確認できます。

- 複数の PR を同時に開いて並行確認できます（エンドポイント URL の付け替えは不要です）。
- LINE ログインや LINEミニアプリ / LIFF 固有の挙動は Preview では検証されないため、認証周りや LIFF API を変更した場合は実機で別途確認してください。
- 既定では PR 間で検証用 DB と R2 バケットを共有します。互換性のない DB 変更を確認する場合は、対象の Preview に別の検証用 DB を割り当ててください。

## 検証データを入れ替える

この操作を実行すると、接続先の Brewlog、Cafelog、共通店舗のデータがすべて入れ替わります。同じ検証 DB を使うほかの PR にも反映されます。途中で失敗した場合は、削除と投入がまとめて取り消されます。

1. 初回だけ、検証用 Supabase プロジェクトの SQL Editor で `CREATE SCHEMA IF NOT EXISTS coffeelog_preview_seed;` を実行します。このスキーマがある DB だけが投入先になります。
2. マイグレーションを適用したあと、次の環境変数を設定し、リポジトリのルートで `pnpm db:seed:preview` を実行します。

   | 環境変数 | 必須 | 値 |
   | --- | --- | --- |
   | `PREVIEW_DATABASE_URL` | 必須 | 検証用 PostgreSQL の接続 URL |
   | `PREVIEW_USER_ID` | 任意 | 検証用ユーザー ID（既定: `preview-user`） |

   `PREVIEW_USER_ID` を変更する場合は、共通ヘルパー `packages/config/src/cloudflare.ts` の `ctx.isPreview` 分岐にある `PREVIEW_USER_ID` と同じ値にしてください。

3. Cafelog の写真を確認する場合は、[検証用 JPEG](../packages/database/db/preview-seed/images/) を R2 の `cafelog-images-preview` バケットにアップロードします。キーは `preview-seed/hot.jpg` と `preview-seed/iced.jpg` です。投入コマンドが入れ替えるのは DB のデータです。検証中にアップロードしたファイルは R2 に残り、写真付きのサンプルを削除した場合は JPEG の再アップロードが必要です。

[検証データの SQL](../packages/database/db/preview-seed/data.sql) には、同名で都道府県が異なる店舗、両アプリから履歴を確認できる店舗、豆の版違いとアーカイブ、ホット・アイスの抽出記録、写真やリンク付きの訪問記録を収録しています。別世帯・別ユーザーの記録は、検証者の一覧に表示されないことを確認するためのデータです。
