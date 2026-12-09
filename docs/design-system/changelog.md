# デザインシステムの変更記録

## 2026年12月10日　抽出フォームのスイッチ（#194）

- [Switch](../../packages/ui/src/components/switch.tsx)を共通部品に追加。Brewlogの新規・編集フォームでリンスと加水に使い、両テーマの部品一覧でオン・オフ・無効・キーボード操作を確認する。

## 2026年12月6日　フォーカス表示の調整（#185）

- **フォーカストークンの見直し**: [semantic.css](../../packages/ui/src/styles/tokens/semantic.css) の `--cl-focus-width` を `3px` から `2px` に調整し、[brewlog.css](../../packages/ui/src/styles/themes/brewlog.css)（`#8f6c52`）と [cafelog.css](../../packages/ui/src/styles/themes/cafelog.css)（`#567d40`）の `--cl-color-focus` を各サーフェス面に対して 3.5〜5:1 程度の落ち着いたブランド調和トーンへ調整した。
- **入力欄の二重枠解消とエラー色維持**: [Input](../../packages/ui/src/components/input.module.css)・[Textarea](../../packages/ui/src/components/textarea.module.css)・[Select](../../packages/ui/src/components/select.module.css) の `:focus-visible` を `outline-offset: calc(-1 * var(--cl-focus-width))` に変更し、スマホでのタップ入力時に外側の二重枠が出ない M3 Outlined 相当の 2px 枠強調とした（`aria-invalid="true"` 時はエラー色を維持）。
- **非操作見出し・スライダー・選択カードの整理**: 画面遷移時のプログラム的フォーカス先である [PageHeading](../../packages/ui/src/components/app-navigation.module.css)（`h1[tabindex="-1"]`）の視覚枠を抑止し、Brewlog [Slider](../../apps/brewlog/src/components/ui/slider.module.css) のドラッグ中表現を State Layer ハローへ分離（通常枠は `--cl-size-slider-thumb-border` へ分離）、[Card](../../packages/ui/src/components/card.module.css) の選択枠色を `--cl-color-action-primary` へ分離した。
- **検証の追加**: [トークン検証テスト](../../scripts/check-design-tokens.test.mjs)・[UI検証スクリプト](../../scripts/ui/baseline.mjs)・[画面回帰検証](../../scripts/ui/review-regressions.mjs) にフォーカス幅・色コントラスト・入力欄内側アウトライン・見出し非表示枠の検査を追加した。

## 2026年12月1日　M3 Styles Phase 3（数値整列・画面遷移・高コントラスト・狭幅耐性仕上げ）

- **`tabular-nums` による数値・日付・件数・評価の整列**: 共通 UI（[LogListControls](../../packages/ui/src/components/log-list-controls.module.css)・[StoreHistory](../../packages/ui/src/components/store-history.module.css)・[RecentRecords](../../packages/ui/src/components/recent-records.module.css)）および Brewlog・Cafelog の数値・日付・件数・金額・評価表示に `font-variant-numeric: tabular-nums` を適用し、一覧や詳細での桁ズレを防止した。
- **M3 View Transitions と `viewTransition` 対応**: [base.css](../../packages/ui/src/styles/base.css) に `::view-transition-old(root)` / `::view-transition-new(root)` による Fade Through 遷移（`--cl-motion-exit` / `--cl-motion-enter` + `--cl-easing-standard`、`prefers-reduced-motion: reduce` では `animation: none`）を定義し、[BottomNavigation](../../packages/ui/src/components/app-shell.tsx)・[FloatingActionButton](../../packages/ui/src/components/fab.tsx) および両アプリの主要画面遷移 `<Link>` に React Router v7 の `viewTransition` を適用した。
- **高コントラスト（`forced-colors: active`）対応**: [base.css](../../packages/ui/src/styles/base.css)・[app-shell.module.css](../../packages/ui/src/components/app-shell.module.css)・[fab.module.css](../../packages/ui/src/components/fab.module.css)・[button.module.css](../../packages/ui/src/components/button.module.css)・[card.module.css](../../packages/ui/src/components/card.module.css) 等で `@media (forced-colors: active)` 環境下におけるフォーカスリング・アクティブナビピル・FAB・ボタン・Tonal カード・ダイアログ・通知の境界視認性を補強した。
- **320px / 200% 拡大耐性・CLS 抑制・状態色整理**: [Segment](../../packages/ui/src/components/segment.module.css) への `text-wrap: balance; word-break: auto-phrase;` 追加、[LogListControls](../../packages/ui/src/components/log-list-controls.module.css) の狭幅・200% 拡大時の折り返し耐性強化に加え、両アプリの 200% 拡大耐性・焙煎度ドット境界コントラスト改善・工程タグの意味色整理・非同期読込時の CLS 抑制を反映した。
- **部品カタログの拡充**: [部品一覧](../../scripts/ui/catalog.tsx) に `FloatingActionButton`・`StoreLink`・`ConfirmDialog` 起動トリガー・`FormNotice`・`ConsentNotice`・`SessionState`・`SettingsProfile`・`SettingsAbout` を追加した。

## 2026年12月1日　M3 Styles Phase 2（共通 UI 部品・Material Symbols Rounded・モバイル導線刷新）

- **アイコン層の統一（[icons.tsx](../../packages/ui/src/components/icons.tsx)）**: Material Symbols Rounded ベースの共通 `<Icon>`（43 種、`xs` 16px〜`xl` 44px、`filled` 対応）を新設し、共通 UI および Brewlog・Cafelog の `lucide-react` 参照・Unicode 代用記号（`›`, `☕`, `❄️`, `🧊` 等）を一掃した（Brewlog の `CoffeeBeansIcon` も `filled` マスク対応）。
- **新規・拡張プリミティブ**: 非操作メタデータ用の [Tag](../../packages/ui/src/components/tag.tsx)（4px 角丸・最小 12px）、一覧追加導線用の [FloatingActionButton](../../packages/ui/src/components/fab.tsx)（56×56px `primary-container`・Elevation L3→L4）、SVG ベースの共通 [Spinner](../../packages/ui/src/components/status.tsx)（`prefers-reduced-motion: reduce` 対応）、`Card` バリアント（`outlined` / `filled` / `elevated`、Compact 16px / 640px+ 24px 余白）、`PageHeading` バリアント（`page` / `hero` / `toolbar`）を整備した。
- **操作・サーフェス・オーバーレイ M3 刷新**: `Button` / `Chip`（8px 角丸・最小 12px・18px アイコン）/ `Input` / `Select` / `Textarea` / `Checkbox` / `Segment` に State Layer・M3 Disabled（12%/38%）・M3 Motion・3px フォーカスリング（`semantic.css`）を適用した。`NoticeProvider` を M3 暗色 Snackbar（`inverse-surface` / `inverse-on-surface` / `inverse-primary`）へ刷新し（スワイプ追従変数のスタイル例外を [exceptions.md](exceptions.md) に記録）、`StoreHistory` 記録モーダルを 640px 未満で Modal Bottom Sheet 化した。
- **確認ダイアログ・ナビ・カード整理**: [ConfirmDialog](../../packages/ui/src/components/form-behavior.tsx) を新設し、両アプリ・`SettingsAbout` の `window.confirm()` やインライン確認枠を M3 Basic Dialog へ統一した。フォーム画面では `AppShell.hideNavigation` でボトムナビを非表示にし、一覧画面の `+ 追加` ボタンを右下 FAB（`hasFab`）へ移設した。また、`LogsList`・`BeansList`・`CafeLogListCard`・`Drippers`・`Grinders` から不要なカード内 `Chip` を撤去し、`Tag` と `·` 区切りの軽量メタデータ行へ整理した（Cafelog `LogDetail` の `h1` 22px >= `h2` 18px 階層是正を含む）。
- **テスト・ガイド同期**: [UI検証スクリプト](../../scripts/ui/baseline.mjs) と [部品一覧](../../scripts/ui/catalog.tsx) を M3 Phase 2 仕様に合わせて更新し、静的検査・単体テスト・ビルドを通過させた。

## 2026年12月1日　M3 Styles 基盤整備・48px タッチ領域・モバイル基本修正

- Material Design 3 に沿ったトークン体系（5 段階 Surface Container、Secondary / Error Container / Inverse ロール、Scrim 32% 一元化、State Layer・Disabled トークン、Elevation 0〜5・レイヤー階層、7 段階 Shape スケール、50ms 刻み Motion Duration と Easing、日本語フォント・M3 Type Scale・ウェイト 400/500/600/700・行高・文字間、アイコン/スピナー/ドット専用寸法）を追加し、既存トークンはエイリアスで互換維持した。
- アイコン・スピナー・ドットへの `--cl-size-target-min` 流用を解消したうえで、主要操作の最小タッチ領域（`--cl-size-target-min`）を 44px から M3 基準の 48px（`3rem`）へ引き上げた。
- iOS/LIFF の自動ズーム防止のため入力欄の文字サイズを `1rem`（16px）へ揃え、全 `:hover` を `@media (hover: hover)` で保護し、4 辺セーフエリア・`overscroll-behavior: contain`・`inputMode`/`enterKeyHint`・`base.css` への日付全面タップ統合・`AddBean`/`EditBean` の未保存破棄確認・装飾アイコンの `aria-hidden`・見出し階層逆転修正を反映した。

## 2026年11月28日　両アプリの枠線

- BrewlogとCafelogでは、入力欄やチェックボックスの境界に Outline を使う。
- カード、区切り線、通知の外枠、ラベルやアイコンで分かる補助操作の枠には Outline Variant を使う。通常の枠付きカードは影を外し、選択や入力エラーは状態に応じた色で示す。

## 2026年11月27日　ホームの文字色

- BrewlogとCafelogのホームでは、見出し・本文・補足情報・評価にニュートラルな文字色を使う。
- 両アプリのページ背景を共通の Surface に揃える。記録一覧の追加ボタンには Primary Container、器具の既定ラベルと写真追加には Tertiary Container を使う。入力の境界と装飾の罫線は Outline と Outline Variant で分ける。
- Brewlogのホームでは、挨拶の直下にプライマリカラーの「抽出を記録する」ボタンを置く。

## 2026年11月25日　一覧カードと定型文のチップ

- BrewlogとCafelogの一覧カード内のラベル、Brewlogの器具の編集・削除、両アプリの店舗リンクに共通チップを使う。表示部分の余白を詰め、ボタンとリンクの操作領域は44px以上を保つ。
- Brewlogの抽出コメントの定型文には、背景なしの枠線付きチップを使う。

## 2026年11月20日　記録の保存と一覧の復帰

- 変更した記録から離れるときは破棄を確認する。送信失敗は操作元の近くに表示し、入力内容を保持する。
- 一覧の条件と、詳細を開いたカードの位置・フォーカスを復元する。温度は文字でも示し、文字を拡大したときは絞り込みと並び順の操作を折り返す。
- ホームの冒頭に記録開始ボタンを置く。Cafelogは訪問日・メモ・写真をフォームの前半にまとめる。日付は日本語の曜日を添え、登録日で補う記録には「登録日」と明示する。

## 2026年11月15日：ホーム・抽出履歴・設定・通知の表示を調整

- ホームの最近の記録は、背景色のないリンクと薄い区切り線で一覧にする。評価は行の上下中央に置き、見出しと「すべて見る」の外側の余白、リストの上下の間隔を揃える。日付は両アプリで `Sat. 2026.10.31` の形式に揃える。
- Brewlogのホームでは「豆を管理」と「履歴を見る」のアイコンの背景色を外し、アイコンを44pxに拡大する。
- Brewlogの抽出履歴は国旗の下の丸で温度を示す。読み上げ用のホット・アイスの名前を付け、評価は行の上下中央に配置する。
- 設定のプロフィールと「アプリについて」は共通部品を使う。通知は内容の上下の余白を揃え、閉じるボタンは操作領域を保ちながら右上に配置する。

## 2026年11月11日：Brewlogの加水欄をチェックボックスに変更（#168）

- 抽出記録の作成・編集で「加水した」を選べるよう、共通Checkboxを使う。選んだ値は記録の保存時に反映する。

## 2026年11月7日：Cafelogの記録詳細の文字と評価を調整

- お店の記録リンクは下線と通常の太さで表示する。コーヒーの4項目は中央の細い仕切り線を挟んで文字のベースラインを揃え、各組の項目を `space-around` で並べる。記録された項目はひと回り大きい太字で示す。
- 記録されていない候補は12pxで表示し、通常の補助文字より淡い文字色を使う。両テーマで背景とのコントラストを確認する。
- 評価は星を中央に置き、その下に点数を小数第1位まで表示する。

## 2026年11月5日：Cafelogの記録詳細とお店一覧を調整

- 記録詳細では都道府県と同じ行に「お店の記録 →」を配置した。コーヒーの見出しは登録済みの国名・品種名・精製方法を順に並べ、対応する国旗を先頭に置く。
- コーヒーの概要はホット・アイスとシングル・ブレンドを表示し、記録された項目を色と太字で示す。評価は専用の行に星と点数を表示する。
- お店一覧では外部リンクの上下と折り返し時の行間を詰め、リンクの操作領域は44px以上を保つ。

## 2026年11月4日：入力フォームの枠線・日付・ラベル階層を調整（#143）

- 両テーマの入力境界色を薄くした。Input・Select・Textareaで共通の公開トークンを使い、白背景とのコントラストはCafelogで約3.22:1、Brewlogで約3.27:1を保つ。
- 日付入力の高さと内部表示を揃え、日付を縦横中央に配置した。ChromiumとWebKitで両テーマ・320/390pxを確認する。
- FieldにlabelVariant="secondary"を追加し、Cafelogの各フレーバーノートのラベルを親見出しより小さく細くした。ラベル・エラーと入力の関連付けは共通Fieldを使う。

## 2026年11月4日：Cafelogの記録詳細でお店とコーヒーを分離

- ページの見出しは「記録の詳細」とし、店名をカード内で最も大きい見出しにした。上段に都道府県とお店・コーヒー記録のリンク、区切り線の下に国・提供方法・豆の種類・評価を配置した。
- 記録詳細のリンクはStoreLinkのicon表示とButtonのicon-lgサイズで丸く表示し、1行3列または4列の等間隔グリッドに並べる。両テーマ・320/390pxで寸法・読み上げ名・操作を確認し、記録詳細の3リンク・4リンク・多数リンクと情報未登録の状態を検証する。

## 2026年11月4日：店舗リンクを小さくし、詳細画面に外部リンクの矢印を表示

- StoreLinkの文字とアイコンを小さくし、共通Buttonのxsサイズで余白も調整した。44px以上の操作領域は維持する。値はcaptionと小アイコンの公開トークンで管理する。
- 記録詳細と店舗詳細ではshowExternalIndicatorを指定し、末尾の外部リンクの矢印でクリックできることを示す。両テーマ・320/390pxで、寸法、矢印の有無、リンク先、ホバー・フォーカス、axeを検証する。

## 2026年11月4日：店舗のWebリンクをチップ表示へ変更

- 共通StoreLinkをButtonのsecondary・smで表示し、背景色と丸みのあるチップに揃えた。店舗詳細のリンクも横並びと折り返しで配置する。
- 両テーマ・320/390pxで、下線がないこと、背景色、丸み、ホバーとキーボードフォーカス、操作領域、axeを確認する。

## 2026年11月4日：店舗のWebリンクにサービス名を表示

- Cafelogの記録詳細と、両アプリの店舗一覧・店舗詳細で、共通StoreLinkによりアイコンとサービス名を表示する。Instagramの公式画像は共通UIへ移した。
- 両テーマ・320/390pxで、Instagram・Google Map・ホームページの文字とアイコン、リンク先、フォーカス、操作領域、画像の読み込みとaxeを画面検証に含める。

## 2026年11月4日：操作結果の通知を二段に配置

- 共通通知の上段に状態の見出しと閉じるボタン、下段に本文を配置した。成功・警告・失敗の背景に既存の用途別トークンを適用し、成功を緑で示す。
- Cafelogの編集完了とBrewlogの作成・編集などには既存の通知処理を使う。両アプリの保存・編集後の通知と、両テーマ・320/390pxでの長文、見出しと本文の位置、成功色、キーボード操作、axeを画面検証に含めた。

## 2026年11月3日：Brewlogの一覧と入力欄を調整

- 豆一覧と抽出履歴の並び替えを共通のSortControlsに揃え、選択中の背景をprimaryにした。並び順の切り替えと読み上げラベルを共通化した。
- SegmentとBrewlogの抽出タイプ・加水の選択背景の角を小さくし、共通の日付入力はブラウザー固有の表示を含めて中央に揃えた。共通部品の変更はCafelogにも適用する。
- Brewlogの国旗の角丸、器具管理メニューの件数の背景・枠線、ホームのホット／アイスの文字を削除した。温度はアイコンの色と読み上げラベルで伝える。豆の管理・ナビに豆のアイコンを使い、豆一覧の編集ボタンを右上に配置した。
- 蒸らし時間の独立入力を削除し、詳細とタイムラインでは一投目の時間を参照する。保存データの変更はDBマイグレーションで管理する。
- 両テーマの部品一覧・画面・フォームを320/390pxで確認する。日付入力はChromiumとWebKitを対象にする。

## 2026年11月3日：器具管理と両アプリの画面を整理

- Brewlogのドリッパー・グラインダー管理を標準カードに揃え、フォームの見出しや入力欄全体に付いていた不要な枠線を取り除いた。挽き目の設定をfieldsetでまとめ、狭い画面では入力欄を縦に並べる。
- 共通Checkboxの表示を小さくし、44px以上の操作領域を維持した。両テーマの部品一覧に、操作領域の端でのクリック、Spaceキー、フォーカス、無効状態の検証を追加した。
- Brewlogの豆一覧の編集と店舗一覧の戻る操作を共通Buttonに揃えた。両アプリの設定カードの余白と見出しを整え、Cafelogの記録詳細ではフレーバーノートを縦に配置した。
- 確認対象は、両アプリのホーム、一覧、詳細、登録・編集、店舗、設定と、Brewlogの器具管理。通常・長文・空・取得失敗・保存失敗の状態を、既存の画面検証と器具名の長文ケースで確認する。

## 2026年11月1日：SelectとInputの高さ

- WebKitでSelectの最小高さが反映されず、Cafelogの精製方法と焙煎度に高さの差が出ていた。共通Selectに入力用トークンの高さを明示し、両アプリでInputと揃えた。
- 両テーマの部品一覧とCafelogの新規・編集フォームに高さの検証を追加した。画面検証はWebKitも選べるようにした。実行方法は[表示・操作の検証](accessibility.md)を参照。

## 2026年11月1日：ヘッダーなしのカードの余白

- CardContentがカードの先頭にある場合にも上の余白を確保し、Cafelog設定のプロフィールとアプリ情報の表示を修正した。
- CardHeaderがあるカードの余白は維持した。両テーマの部品一覧とCafelog設定の画面検証に余白の確認を追加した。

## 2026年11月1日：標準CSSへの一括移行

- トークンの値をCSS、公開名・型・必須条件をcontract、利用方法をこのガイドへ分けた。
- 両テーマの補助文字、薄い面、入力境界、操作・通知・温度・焙煎度の役割を整備した。
- 共通UI、両アプリの全画面、Field、固定ナビ、Dialogと画像操作をCSS Modulesへ移した。
- Tailwindと関連依存、旧変数、仮のCSS公開口を削除した。
- 両テーマの部品一覧、トークン・CSS・クラス参照・ガイドの検査、画面・操作・アクセシビリティ検証を整備した。
- 両アプリの公開と公開後の確認を完了した。[公開結果と復旧手順](release-verification.md)を参照。
- 変更理由と確認結果は[実施記録](migration-status.md)、最終確認と公開は[実装計画](../design-system-implementation-plan.md)に記録する。

## 今後の記録

- 変更した役割や部品、変更理由、両アプリへの影響、検証結果へのリンクを記す。
- APIやトークンの一覧と値は複製せず、定義元へリンクする。
