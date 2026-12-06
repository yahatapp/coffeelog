# トークンとテーマ

## 値を変える場所

- 基本値は[primitives.css](../../packages/ui/src/styles/tokens/primitives.css)に置く。部品から直接参照しない。
- 共通の用途別の値は[semantic.css](../../packages/ui/src/styles/tokens/semantic.css)に置く。
- ブランドの配色は[brewlog.css](../../packages/ui/src/styles/themes/brewlog.css)と[cafelog.css](../../packages/ui/src/styles/themes/cafelog.css)に置く。ブランドの基本値と、それを使う公開名を同じ要素に定義する。
- 公開名・型・必須条件は[contract.json](../../packages/ui/src/styles/tokens/contract.json)に記す。値はCSSだけで管理する。

## 色の役割

[Material Design 3の色の役割](https://m3.material.io/styles/color/the-color-system/)に沿って、面とその上の文字・アイコンの色を組み合わせる。現時点はライト配色固定（`color-scheme: light`）とし、将来のダーク配色追加に備えてテーマ層へ面・役割を集約する。

| 役割 | 用途 |
| --- | --- |
| Surface / Surface Container (Lowest〜Highest) | ページ背景は Surface、カード・ナビゲーション・ダイアログなどの階層はブランド色相を微かに含む 5 段階の Surface Container（Lowest〜Highest）で表現する。 |
| Primary Container / On Primary Container | 記録一覧から記録を追加する主要操作（FAB など）の背景と文字・アイコン。 |
| Secondary / On Secondary・Secondary Container / On Secondary Container | 選択状態のピル（ボトムナビゲーションなど）や補助的な強調面の背景と文字・アイコン。 |
| Tertiary / On Tertiary | 差し色と、その色で塗った面に載せる文字・アイコン。 |
| Tertiary Container / On Tertiary Container | 器具の「デフォルト」ラベルや写真追加のような、個別に目を留めてほしい要素の背景と文字・アイコン。 |
| Error / Error Container / On Error Container | エラー・破壊的操作の強調色と、エラー面・メッセージ用のコンテナ配色。 |
| Inverse Surface / Inverse On Surface / Inverse Primary | 反転面（スナックバーや暗色オーバーレイ上の要素）の背景・文字・操作色。 |
| Outline / Outline Variant | 入力欄やチェックボックスなど、境界が操作の手がかりになる場合は Outline。カード、区切り線、ラベルやアイコンで識別できる補助操作の枠は Outline Variant を使う。 |
| Focus | キーボード操作や入力欄のフォーカス表示には `--cl-focus-width`（2px）と、各サーフェスに対して 3.5〜5:1 程度の落ち着いたコントラストを持つ `--cl-color-focus` を使う。 |
| Scrim・State Layer・Disabled | モーダル背面の遮蔽には Scrim、ホバー・フォーカス・押下・ドラッグ状態には State Layer（不透明度・`color-mix()`）、無効状態には Disabled コンテナ・コンテンツ用トークンを使う。 |

## Elevation・Shape・Motion・Typography の体系

- **Elevation・Layer**: 6 段階の 2 層シャドウ（`--cl-elevation-0`〜`5`）と、重なり順を表す階層トークン（`nav` < `floating` < `popover` < `scrim` < `overlay` < `notice`）を使う。
- **Shape**: 基本値に M3 の 7 段階角丸スケールとチェックボックス角丸を置き、用途別トークン（`none` / `checkbox` / `xs` / `field` / `control-inner` / `chip` / `card` / `dialog` / `action` など）から参照する。
- **Motion**: 50ms 刻みの時間トークンと M3 イージング曲線（Standard / Emphasized / Enter / Exit / Linear）を組み合わせて使う。
- **Typography**: 日本語環境を前提としたフォントスタック（`--cl-font-plain` / `--cl-font-brand`）と M3 Type Scale、ウェイト（400/500/600/700）、行高、CJK 向け文字間トークンを使う。
- **アイコン・スピナー・ドット寸法**: タッチ領域（`--cl-size-target-min`、M3 基準の 48px 最小操作領域）や文字サイズを流用せず、アイコン・スピナー・ドット専用の寸法トークンを使う。
- 移行期間中は既存の互換トークン（`--cl-color-action-*`、`--cl-shadow-card`、`--cl-font-size-*`、`--cl-radius-control` など）をエイリアスで維持する。

## 公開名の追加

1. 既存の公開名で意味が合うものを探す。
2. 不足する用途を`--cl-`で始まる名前にする。
3. contractに型と必須条件を追加し、共通CSSか両テーマに値を定義する。
4. 色は前景・背景・操作状態を組で確認する。
5. 利用箇所、[変更記録](changelog.md)、検証を更新する。

名前と型の一覧はcontractを参照する。この文書に値や一覧を複製しない。部品内だけの一時変数は`--_`で始め、同じCSS Module内で定義する。

## CSSの入口

- 両アプリは`main.tsx`の最初に`index.css`をimportする。
- `index.css`から`@yahatapp/ui/styles.css`と自分のテーマを一度だけ読み込む。
- htmlの`data-app-theme`は、[Brewlog](../../apps/brewlog/index.html)と[Cafelog](../../apps/cafelog/index.html)で初期値を指定する。
- layerの順序とreset・baseの取り込みは[共通入口](../../packages/ui/src/styles/index.css)が定義する。

## CSS Modulesでの利用

部品は`components`、ページは`pages` layerを使う。以下はページの例である。

```css
@layer pages {
  .root {
    padding: var(--cl-space-page-inline);
    color: var(--cl-color-text);
    background: var(--cl-color-surface);
  }
}
```

- クラスはデフォルトimportし、`styles.root`のようにドット形式で参照する。
- JSXで固定の色や寸法をstyleに渡さない。データから計算する位置などは[例外](exceptions.md)に従う。
- 要素名だけのセレクターと`:global`を部品に書かない。
- 共通部品の内部DOMや背景・内部余白をページから上書きしない。外側の配置はラッパーで扱う。

## 検査

- `pnpm check:design`は、両テーマの欠落・参照切れ・循環・型の不適合、基本値への直接参照、`background`ショートハンドを含む生カラー直書きを検出する。
- 値の検査は、`color`（hex / `rgb()` / `oklch()` / `color-mix()`）、`length`（単位なし`0`・負値・`em`含む）、`duration`、`easing`（`linear` / `cubic-bezier()` / `linear()`）、`number`、`font`、`shadow`と`var(--name)`参照を対象にする。新しいCSS構文を値に使う場合は、検証器と失敗検出テストも更新する。
- 新しい単位や色表現を、検査だけ無効にして導入しない。
