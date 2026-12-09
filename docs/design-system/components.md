# 共通部品の選び方

## 入力と操作

| 場面                   | 部品と定義元                                                                                                                                                              | 実装時の確認                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 保存・追加・削除       | [Button](../../packages/ui/src/components/button.tsx)                                                                                                                     | loadingでSpinner表示と連打防止を行う。遷移はasChildとLinkを組み合わせる                       |
| 主要な追加導線（一覧） | [FloatingActionButton](../../packages/ui/src/components/fab.tsx)                                                                                                          | Primary Container・右下のSafe Area＋ナビ上固定配置。配置画面はAppShellに`hasFab`を渡す        |
| アイコン               | [Icon](../../packages/ui/src/components/icons.tsx)                                                                                                                        | Material Symbols Roundedの共通SVG。装飾時は`label`を省き、単独意味アイコンのみ`label`を付ける |
| 入力                   | [Field](../../packages/ui/src/components/field.tsx)と[Input](../../packages/ui/src/components/input.tsx)・[Textarea](../../packages/ui/src/components/textarea.tsx)       | Fieldのrender propsを入力へ渡し、id・説明・エラーを結ぶ                                       |
| 選択                   | [Select](../../packages/ui/src/components/select.tsx)・[Segment](../../packages/ui/src/components/segment.tsx)・[Checkbox](../../packages/ui/src/components/checkbox.tsx)・[Switch](../../packages/ui/src/components/switch.tsx) | 選択肢の名前、選択中、disabledを確認する                                                      |
| 情報のまとまり         | [Card](../../packages/ui/src/components/card.tsx)                                                                                                                         | `variant`（outlined / filled / elevated）と標準Header・Content・Footerを使う                  |
| 非操作ラベル           | [Tag](../../packages/ui/src/components/tag.tsx)                                                                                                                           | アーカイブ・デフォルト・温度等の小さな表示専用ラベルに使う（4px角丸・48px領域なし）           |
| 操作付きチップ・リンク | [Chip・ChipButton・ChipLink](../../packages/ui/src/components/chip.tsx)                                                                                                   | 定型文入力・外部リンク等の操作対象に使う（8px角丸・最小12px・18pxアイコン・48px以上）         |

- variant・size・状態の正確な型は定義元を参照する。
- `Icon`はMaterial Symbols Roundedベース（`xs` 16px / `sm` 18px / `md` 20px / `lg` 24px / `xl` 44px、`filled`対応）を使い、`lucide-react`やUnicode代用記号を新規追加しない。
- `Card`の`variant`は既定が`outlined`（Outline Variant枠・影なし）で、強調面には`filled`、浮き上がり面には`elevated`を使う。余白はCompact幅（640px未満）で16px、それ以上で24pxになる。CardContentはカードの先頭に置くと全方向に余白が入り、CardHeaderの後では上の余白を省く。
- `FloatingActionButton`は一覧画面（`/beans`, `/logs`）の主要追加操作として右下に配置し、`AppShell`（内部の`PageLayout`）に`hasFab`を指定して一覧末尾の重なりを防ぐ。
- iconボタンには操作名を付ける。装飾アイコンは`label`を指定せず`aria-hidden="true"`として読み上げ対象から外す。
- Switchはリンスや加水などのオン・オフに使う。ラベルのクリックとSpaceキーで切り替えられる。つまみの位置で状態を示し、操作領域は48px以上を確保する。
- Checkboxは見た目と操作領域を分ける。小さな枠の周囲も48px以上の範囲で操作でき、ラベルのクリックとSpaceキーで切り替えられる。
- ButtonにclassNameを渡して見た目を変える前に、既存の型付きAPIで表せるか確認する。Hover/ActiveはM3 State Layer（8% / 10%）、無効状態はM3 Disabled（12% / 38%）を使う。
- Buttonの`outline-variant`は、ラベルやアイコンが背景に対して4.5:1以上あり、それだけで操作対象が分かる場合に使う。
- 操作を伴わないカード内の表示ラベルには`Chip`ではなく`Tag`または`·`区切りの軽量メタデータ行を使い、`ChipButton`・`ChipLink`は抽出コメントの定型文入力や店舗外部リンクなど操作対象に限定する。操作できるチップは、表示部分の余白（上下4px・左右12px）と8px角丸・最小12px文字サイズ・18pxアイコンを保ちながら48px以上の操作領域を確保する。
- チップの`textSize="caption"`もM3最小文字サイズ（12px）を下回らない。
- Cardの外枠は Outline Variant で囲い、選択状態を示す枠にはアクションプライマリ色を使う。
- 必須、invalid、read-only、disabled、loading、hover、focusは、利用する部品の状態として確認する。入力欄（`Input`・`Textarea`・`Select`）の`:focus-visible`は外側の二重枠を出さず、`outline-offset: calc(-1 * var(--cl-focus-width))`で自身の枠線を2px相当に強調する（`aria-invalid="true"`時はエラー色を維持）。画面遷移時のプログラム的フォーカス先となる`PageHeading`（`h1[tabindex="-1"]`）は非操作要素のため視覚枠を表示しない。
- FieldのlabelVariant="secondary"は、fieldset内の繰り返し入力など、親見出しの下にあるラベルに使う。小さめの通常ウェイトと補助文字色で階層を示し、入力との関連付けは保つ。

## 複合部品と画面状態

| 場面                       | 定義元                                                                                                                 |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 読み込み・失敗・空         | [Spinner・Loading・ErrorState・EmptyState](../../packages/ui/src/components/status.tsx)                                |
| 操作結果の通知             | [NoticeProvider](../../packages/ui/src/components/notices.tsx)と[notify](../../packages/ui/src/lib/notices.ts)         |
| 確認ダイアログ・離脱防止   | [ConfirmDialog・useUnsavedChanges・FormNotice](../../packages/ui/src/components/form-behavior.tsx)                     |
| 一覧の絞り込み・並び替え   | [LogListControls・SortControls](../../packages/ui/src/components/log-list-controls.tsx)                                |
| 店舗検索・履歴             | [StoreList・StoreHistory](../../packages/ui/src/components/store-history.tsx)                                          |
| 外枠・固定ナビ・認証・同意 | [app-shell](../../packages/ui/src/components/app-shell.tsx)と[PageLayout](../../packages/ui/src/components/layout.tsx) |
| 設定画面セクション         | [SettingsProfile・SettingsAbout](../../packages/ui/src/components/settings-sections.tsx)                               |

- 単純な操作は意味の正しいHTMLを使う。Dialog・AlertDialog・Toast等の複雑な対話はBase UIを使う。
- 成功・警告・失敗を見た目だけで区別せず、アイコン・見出し文言・本文と次の操作を示す。
- 通知はM3暗色Snackbar（`inverse-surface`背景・`inverse-on-surface`文字・`inverse-primary`アイコン・Elevation L3）で表示し、上段にアイコン・状態見出し・閉じるボタン、下段に操作結果の本文を配置する。スワイプ方向追従と開閉モーションを備え、成功は5秒後に閉じ、警告・失敗は閉じる操作まで残す。
- 削除・未保存破棄・ログアウト等の確認は`window.confirm()`を使わず、共通の`ConfirmDialog`（M3 Basic Dialog、`surface-container-high`、28px角丸、Elevation L3）に統一する。
- `AppShell`の`BottomNavigation`は`activeIcon`で選択中の塗り潰しアイコンを切り替え、フォーム画面（新規・編集・詳細のインライン編集）では`hideNavigation`でナビゲーションを非表示にする。
- `StoreHistory`の記録モーダルはCompact幅（640px未満）でModal Bottom Sheet（上端28px角丸・下端スライド）として開き、640px以上で中央Dialogとして開く。
- `Loading`と`Button`の`loading`状態は共通`Spinner`（SVGベースM3 Indeterminate Circular Progress、`prefers-reduced-motion: reduce`時は停止表示）を使う。
- Cafelogの記録の作成・編集・削除、Brewlogの記録・豆・器具の更新結果は共通のMutationCacheで通知する。ページ遷移後も通知を表示し、写真だけ保存できなかった場合は成功の代わりに警告を表示する。
- 色や寸法の新しい意味が必要なら、部品の型とトークンを同じ変更で整備する。

- 店舗の外部リンクは[StoreLink](../../packages/ui/src/components/store-link.tsx)を使う。URLからサービスを判別し、ChipLink（8px角丸・18pxアイコン、Instagram公式PNGは16px）にサービス名を表示する。showExternalIndicatorで外部リンクの矢印を添える。Cafelogの記録詳細はappearance="icon"でアイコンだけを表示し、共通Buttonのicon-lgサイズ（24pxアイコン）を使う。アイコンだけのリンクには読み上げ名とtitleを付ける。店舗一覧では店舗を開くボタンと外部リンクを別の操作として配置する。Cafelogの一覧ではStoreListのlinkSpacing="compact"で店名とリンクの上下の余白を詰める。

## 実行できる例

- `pnpm ui:dev`で部品一覧を開く。実装は[部品一覧のコード](../../scripts/ui/catalog.tsx)を参照する。両テーマのvariant・size・入力状態を確認できる。
- 実フォームは[BrewlogのBeanFields](../../apps/brewlog/src/components/forms/BeanFields.tsx)と[CafelogのCafeLogForm](../../apps/cafelog/src/components/CafeLogForm.tsx)を参照する。
- 画像のDialogは[ImagePreview](../../apps/cafelog/src/components/ImagePreview.tsx)、店舗のDialogは[StoreHistory](../../packages/ui/src/components/store-history.tsx)を参照する。
