# スタイルの例外

## 現在認めるもの

| 対象                         | 理由と範囲                                                                                                                                      | 定義元                                                                                                                                      |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Sliderの目盛り位置           | 値から百分率を計算する。計算した位置だけstyleに渡す                                                                                             | [slider](../../apps/brewlog/src/components/ui/slider.tsx)                                                                                   |
| media・containerの境界       | 幅の境界値をCSS変数で指定できないため、条件に直接記す                                                                                           | [フォーム](../../apps/brewlog/src/components/forms/forms.module.css)、[カード](../../packages/ui/src/components/card.module.css)、[モーダル](../../packages/ui/src/components/store-history.module.css) |
| SVGの図形と描画寸法          | 図形データとアイコン描画の属性を保持する。部品の反応領域はCSSで決める                                                                           | 各アイコンと[Button](../../packages/ui/src/components/button.module.css)                                                                    |
| reduced-motionの共通ルール   | 通常の部品指定より優先し遅延・継続時間を即時化するため、共通base内だけimportantを使う                                                           | [base.css](../../packages/ui/src/styles/base.css)                                                                                           |
| ネイティブ入力のブラウザー差 | 日付・数値欄のappearance等を入口で揃える。通常のpropsでは指定できないWebKit内部表示をflexで縦横中央に揃え、`::-webkit-calendar-picker-indicator`を全面透過のタップ領域（`inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer`）として両アプリ共通のbaseへ統合する。共通Inputの日付欄は高さも固定し、両テーマ・Chromium/WebKitで空欄・入力済みの中央寄せと全面タップ操作を確認する | [base.css](../../packages/ui/src/styles/base.css)、[Input](../../packages/ui/src/components/input.module.css) |
| Base UI Toast のスワイプ追従変数 | `@base-ui/react/toast` の `Toast.Root` がドラッグ中にインライン更新する実行時CSS変数 `--toast-swipe-movement-x` / `--toast-swipe-movement-y` を、ローカル変数 `--_swipe-x` / `--_swipe-y`（既定値 `0px`）経由で `transform: translate3d(...)` に適用する（スワイプ移動中 `[data-swiping]` と終了遷移 `[data-ending-style]` に影響）。公開トークンでは表現できないため `--_swipe-x` / `--_swipe-y` 定義行のみ `stylelint-disable-next-line custom-property-pattern` を付与し、`check-css-modules.mjs`・`stylelint`・両テーマの通知表示・スワイプ閉じを確認する | [Notice](../../packages/ui/src/components/notices.module.css) |

## 新しい例外の記録

- 目的、対象ファイル、通常のトークン・propsで表せない理由、影響する状態、確認方法をPRとこの文書に記す。
- 例外を追加する変更で検証を更新する。警告だけで通す設定や、広い検査除外を追加しない。
- Base UIが公開する実行時CSS変数を使う場合は、公開APIと用途を明記する。
- 条件がなくなった例外は、実装と検査を通常の規約へ戻して削除する。
