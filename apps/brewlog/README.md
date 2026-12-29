# Brewlog

A lightweight coffee brewing log application for personal/couple use, running as an unverified LINE MINI App.

## 🚀 技術スタック

- **Frontend:** React (Vite) + `@yahatapp/ui` (CSS Modules / Base UI)
- **Backend:** Hono (Cloudflare Workers)
- **Database:** Supabase + Drizzle ORM
- **Authentication:** LINE MINI App ID Token Verification (`@line/liff` + jose JWKS + Allowlist)

## 🛠 開発準備

このプロジェクトでは、リポジトリルートでの **Nix + direnv** を推奨しています。

1.  **リポジトリをクローン**
2.  **環境変数の設定**
    `apps/brewlog/.env.example` を参考に、以下のファイルを作成してください。
    - `.env.development`: フロントエンド用 (`VITE_LINE_MINI_APP_LIFF_ID` など、開発用内部チャネルの値)
    - `.dev.vars`: バックエンド用 (`DATABASE_URL`, `LINE_MINI_APP_CHANNEL_ID`, `ALLOWED_LINE_USER_IDS` など、開発用内部チャネルの値)
    - `.env`: データベース・マイグレーション用 (`DATABASE_URL`)
3.  **セットアップ（リポジトリルートから実行）**

    ```bash
    direnv allow  # Nix環境の有効化
    pnpm install --frozen-lockfile
    pnpm run hooks:install
    ```

## 💻 ローカル開発・デバッグ

LINEミニアプリとしてローカルで動作確認を行うには、開発サーバーとトンネル（ngrok等）の起動が必要です。

### 1. 開発サーバー (フロントエンド + Worker API) の起動

`@cloudflare/vite-plugin` により、単一のコマンドでフロントエンドと Hono API が起動します。

```bash
pnpm --filter brewlog dev
```

デフォルトでは `http://localhost:5173` で起動します。

### 2. トンネルの起動 (ngrok)

LINEミニアプリはインターネットからアクセス可能なHTTPSエンドポイントを必要とするため、ngrok等でポート `5173` を公開します。

```bash
ngrok http 5173
```

起動後、発行されたURL（例: `https://xxxx.ngrok-free.dev`）をコピーします。

> [!IMPORTANT]
> `.env.development` の `VITE_ALLOWED_HOSTS` に、使用するngrokのホスト名（例: `xxxx.ngrok-free.dev`）を追加してください。複数のホストがある場合はカンマ区切りで指定できます。

### 3. LINEミニアプリの設定

[LINE Developers Console](https://developers.line.biz/console/) にログインし、該当するLINEミニアプリチャネルの **ウェブアプリ設定 → 開発用 → エンドポイントURL** を ngrok で発行されたURLに更新します。

これで、LINEアプリ内から開発用URL（`https://miniapp.line.me/{開発用LIFF ID}`）でアクセスしてデバッグが可能になります。

## 🗄 データベース管理

Drizzle ORMを使用してスキーマを管理しています。

- **マイグレーションファイルの生成:** `pnpm --filter brewlog db:generate`
- **マイグレーションの適用:** `pnpm --filter brewlog db:migrate`

## 📦 その他のコマンド

- `vp check`（またはルートで `pnpm check`）: 構文チェック、フォーマット、型チェックを一括実行
- `vp check --fix`: 自動修正
- `pnpm run guard:secrets:ci -- <base> <head>`（ルート）: 指定したコミット範囲の秘密情報スキャン
- `pnpm run guard:changes`（ルート）: 秘密情報カナリア、lint・型、テストをまとめて検証
- `pnpm --filter brewlog build`（`vp build`）: 本番用ビルド
- `pnpm --filter brewlog deploy`: 本番環境（Cloudflare Workers）へのデプロイ

### pre-commitとAIエージェントのガード

Lefthookのpre-commitでは、ステージ済みの内容だけを対象に、Betterleaks、Vite+、
`git diff --check`、512 KBを超えるファイルの拒否を実行します。BetterleaksはNix dev shellに
含まれます。Codex Cloudでも`.codex/setup.sh`が同じ`flake.nix`を評価し、Node.js、pnpm、
Betterleaksなどをローカル・CIと同じNix環境から利用します。セットアップ時にはPlaywrightの
ChromiumとLinux依存パッケージも導入し、ヘッドレス起動を確認します。Chromiumだけを手動で
再導入する場合は`pnpm --filter brewlog browser:install`、Linux依存パッケージも含める場合は
`pnpm --filter brewlog browser:install:with-deps`を実行してください。

クラウド上のAIエージェントはコミットを作らず差分だけを返す場合があるため、Git hookだけに
依存しません。ルート直下の`.agents/hooks.json`のStop hookでは現在の作業ツリーを検査します。PRのCIでは
baseからheadまでの全コミットを検査するため、PR内で追加後に削除された秘密も検出しますが、
既存履歴全体は走査しません。
ガードを個別に確認する場合はリポジトリルートから次を実行してください。

```bash
pnpm run guard:betterleaks-canary
pnpm run guard:secrets:ci -- <base-sha> <head-sha>
pnpm run guard:changes
```

## 🔄 CI/CD (GitHub Actions)

Pull Requestでは`.github/workflows/ci.yml`がNix dev shell内でチェック、テスト、ビルド、
本番依存関係のセキュリティ監査を実行します。`main`へマージされると
`.github/workflows/deploy-brewlog.yml`が同じ環境でリリースを再検証し、DBマイグレーション適用後にCloudflare Workersへ
デプロイします。Vite+はルートのdevDependencyとlockfileで管理しています。

ローカルでCI相当の検証を行う場合は、リポジトリルートから次を実行してください。

```bash
nix develop --command pnpm install --frozen-lockfile
nix develop --command pnpm run guard:betterleaks-canary
nix develop --command pnpm run guard:secrets:ci -- <base-sha> <head-sha>
nix develop --command pnpm check
nix develop --command pnpm test
nix develop --command pnpm build
nix develop --command pnpm audit --prod --audit-level moderate
```

### GitHub EnvironmentとCloudflareの設定

1. GitHubの **Settings → Environments** で`production-brewlog`を作成します。
2. `production-brewlog`のEnvironment secretsへ次を登録します。
   - `CLOUDFLARE_API_TOKEN`: 下記の最小権限で作成したAPI token
   - `CLOUDFLARE_ACCOUNT_ID`: Cloudflare Account ID
   - `DATABASE_URL`: マイグレーション対象となる本番Supabase PostgreSQLの接続URL
3. `production-brewlog`のEnvironment variablesへ次を登録します。
   - `VITE_LINE_MINI_APP_LIFF_ID`: LINEミニアプリ（本番用内部チャネル）のLIFF ID
   - `VITE_GA4_MEASUREMENT_ID` / `VITE_CLARITY_PROJECT_ID`（任意）
     `VITE_`変数はブラウザ向けbundleへ埋め込まれるため、秘密情報は設定しないでください。
4. Workerの実行時secretはローカルから登録します。GitHub Actionsが
   マイグレーションに使用するEnvironment secretとWorkerの実行時secretは別管理のため、
   `DATABASE_URL`は同じ値を両方へ登録してください。その他の実行時secretはGitHubへ
   渡す必要はありません。

```bash
pnpm exec cf workers secrets update DATABASE_URL --worker brewlog --text "<value>"
pnpm exec cf workers secrets update LINE_MINI_APP_CHANNEL_ID --worker brewlog --text "<value>"
pnpm exec cf workers secrets update ALLOWED_LINE_USER_IDS --worker brewlog --text "<value>"
```

#### Cloudflare Account API tokenの最小権限

個人プロフィールに紐づくGlobal API KeyやUser API tokenではなく、デプロイ先アカウントが
所有する**Account API token**を使用します。Cloudflare Dashboardでデプロイ先アカウントを
選択し、**Manage Account → Account API Tokens → Create Token**から作成してください。

| 設定        | 値                                            |
| ----------- | --------------------------------------------- |
| Token name  | `brewlog-github-actions-deploy`など任意の名前 |
| Permissions | **Account → Workers Scripts → Edit**          |

このリポジトリの`cloudflare.config.ts`はWorkers RoutesやKV、R2、D1を使用していないため、
現在の`cf deploy`にZone権限や各ストレージ製品の権限は不要です。Account API tokenは
作成元アカウントに紐づきます。`Workers Scripts:Edit`はそのアカウント内のWorkerに対する
権限であり、特定のWorker名だけには限定できません。

作成したtokenを`production` Environmentの`CLOUDFLARE_API_TOKEN`へ、そのアカウントIDを
`CLOUDFLARE_ACCOUNT_ID`へ登録します。token自体は表示時に一度だけコピーし、リポジトリや
ログへ保存しないでください。登録後は、ローカルで環境変数を設定して次のコマンドを実行すると、
`cf`が`Account API Token`として認識していることを確認できます。

```bash
pnpm exec cf auth whoami
```

Account API tokenは個人ユーザーの所属状態に依存しないため、CI/CDのような機械アクセスに
適しています。Global API Key、Cloudflareメールアドレス、`CLOUDFLARE_API_KEY`はGitHubへ
登録しません。

将来、独自ドメインのrouteをworkflowから変更する場合はZoneの`Workers Routes:Edit`を、
KV、R2、D1などをworkflowから操作する場合は対象サービスの権限をその時点で追加してください。
DBマイグレーションはCDに含めていないため、Supabaseの認証情報もこのtokenには不要です。

### `main`のbranch protection

workflowファイルだけでは、失敗したCIを無視したマージを防止できません。GitHubの
**Settings → Rules → Rulesets**で`main`を対象とするrulesetを作成し、次を設定してください。

1. Pull Requestを必須にします。
2. required status checksを有効化し、`CI / Verify`を必須にします。
3. マージ前にbranchが最新であることと、conversationの解決を必須にします。
4. force pushとbranch削除を禁止します。

branch protectionはGitHubリポジトリ管理者権限が必要なサーバー側設定のため、
リポジトリ内のファイル追加だけでは有効になりません。

### デプロイとDBマイグレーション

デプロイは`main`へのpush時、またはActions画面からの手動実行時に開始します。同時に
複数の本番デプロイが走らないよう`production` concurrency groupを使用しています。
DBマイグレーションは本番DBを変更するため、自動デプロイには含めていません。

### 蒸らし時間の廃止（0019）

`0019_many_sunfire.sql`は`brewlog.brew_logs.blooming_time`を削除します。
蒸らし時間を廃止する依頼に伴う削除で、既存の`brew_pours`（一投目の時間を含む）とその他の記録は変更しません。
詳細画面とタイムラインは一投目の`duration`を参照します。注水レシピがない記録には蒸らし時間を表示しません。

適用前にDBのバックアップを確保してください。独立項目だけに保存されていた蒸らし時間は、削除後には復元できません。
新旧の値が異なっていても一投目の時間を上書きしません。旧アプリは削除した列を参照するため、この変更を含むアプリと合わせてマイグレーションを適用します。
DB接続を設定した環境で`pnpm --filter brewlog db:migrate`を実行し、更新後のアプリを公開します。
