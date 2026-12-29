# Coffeelog Monorepo

This repository contains two independently deployed unverified LINE MINI App applications:

- `apps/brewlog`: home-brewing records
- `apps/cafelog`: café visit and coffee records

pnpm workspaces manage dependencies and Turborepo orchestrates checks, tests, and builds. Each app keeps its own Cloudflare Worker (`cloudflare.config.ts`), Vite entry (`vite.config.ts`), database migrations, LINE MINI App LIFF ID, and production deployment, using shared configuration helpers from `packages/config` (`@yahatapp/config`). Repository-wide tooling and policy configs (`tsconfig.base.json`, `turbo.json`, `lefthook.yml`, `.gitleaks.toml`, `.envrc`, `.agents/hooks.json`, `SECURITY.md`, and shared guard scripts under `scripts/`) live at the repository root. `packages/database` defines both record schemas and the shared store directory.

## Development

Enter the Nix development shell and install the workspace dependencies once from the repository root:

```sh
nix develop
pnpm install --frozen-lockfile
```

Common commands:

```sh
pnpm dev
pnpm check
pnpm test
pnpm build
pnpm ui:dev
pnpm test:ui
pnpm turbo run check test build --affected
```

Run a command for one application with a pnpm filter:

```sh
pnpm --filter brewlog dev
pnpm --filter cafelog test
```

## CI/CD

UI conventions and verification commands are documented in [the design system guide](docs/design-system/README.md).

CI uses Turborepo's affected-package detection. Design-system and UI checks run independently for every eligible CI run, including guide-only changes. Production deployments remain independent and are selected by changed paths:

- `.github/workflows/deploy-brewlog.yml`
- `.github/workflows/deploy-cafelog.yml`

Create these GitHub Environments in the monorepo repository before enabling deployments:

| Environment          | Secrets                                                         | Variable                                                                           |
| -------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `production-brewlog` | `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `DATABASE_URL` | `VITE_LINE_MINI_APP_LIFF_ID`, `VITE_GA4_MEASUREMENT_ID`, `VITE_CLARITY_PROJECT_ID` |
| `production-cafelog` | `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `DATABASE_URL` | `VITE_LINE_MINI_APP_LIFF_ID`, `VITE_GA4_MEASUREMENT_ID`, `VITE_CLARITY_PROJECT_ID` |

The deploy workflows apply the shared, Cafelog and Brewlog database migrations together, then deploy only that application's Worker. The migration command uses a transaction advisory lock to serialize concurrent deployments and preserve consistency across the shared store history. A change under `packages/` or to root build configuration intentionally triggers both deployments.

Brewlog と Cafelog を PR で確認するための初期設定と使い方は [Workers Previews](docs/worker-previews.md) を参照してください。

店舗登録・共有とデータ移行の詳細は [docs/stores.md](docs/stores.md) を参照してください。

GA4とClarityの設定・同意・検証手順は [docs/analytics.md](docs/analytics.md) を参照してください。
