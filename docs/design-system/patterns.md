# 画面と文言のパターン

## 入力と保存

- 単一の入力はFieldでラベル・説明・エラーを関連付ける。
- 動的な入力にも一意のidと名前を付ける。複数入力のまとまりにはfieldsetとlegendを使う。
- 保存待機はButtonのloadingとフォームの無効化で示す。
- 保存失敗後は入力値を保持し、再実行できる状態に戻す。
- 一部だけ保存できた場合は、保存済みの内容と次の操作を明示する。[画像付き保存](../../apps/cafelog/src/lib/saveLog.ts)が実装例である。

## データ取得と空の一覧

- 取得中はLoading、失敗時はErrorStateと再試行、データがない場合はEmptyStateを使う。
- エラーを空データと同じ表示にしない。
- 絞り込みで0件になった場合は、元のデータがない場合と文言を分ける。
- 読み込みや取得失敗のテスト用応答は[画面検証](../../scripts/ui/baseline.mjs)に追加する。

## 通知と確認

- 操作が完了したら結果を通知する。失敗の通知には、次にできる操作を書く。
- 操作結果通知はM3暗色Snackbar（`inverse-surface` / `inverse-on-surface`）で統一し、Base UIの通知機能で未展開時の読み上げ用領域とフォーカス時の操作を分けて提供する。
- モーダルは名前を持たせ、背景の操作制限、Tab移動、Escape、閉じた後のフォーカスを確認する。
- 削除確認・未保存変更の破棄・ログアウトなどの確認操作では、`window.confirm()`やページ内確認枠ではなく共通の[ConfirmDialog](../../packages/ui/src/components/form-behavior.tsx)（M3 Basic Dialog、`confirmVariant="danger"`）を使う。開いた際にダイアログ内へフォーカスが移り、キャンセル後に元のボタンへ戻ることを確認する。[記録詳細](../../apps/cafelog/src/pages/LogDetail.tsx)と[豆詳細](../../apps/brewlog/src/pages/Beans/BeanDetail.tsx)が実装例である。

## 固定ナビと画面の余白

- AppShellとPageLayoutで本文の幅と下余白を決める。ページ側で同じ余白を重ねない。
- フォーム画面（作成・編集ルートおよびインライン編集モード）では`AppShell`に`hideNavigation`（内部`PageLayout`へ`withoutNavigation`を伝播）を指定して固定ボトムナビゲーションを非表示にし、入力領域と下部操作を見やすく保つ。
- 一覧画面の主要な追加導線は右下の[FloatingActionButton](../../packages/ui/src/components/fab.tsx)へ集約し、`AppShell`に`hasFab`を指定してリスト末尾がFABと重ならない余白を確保する。
- 固定ナビの高さ、セーフエリア、本文末尾の余白を揃える。
- 末尾の入力・保存・フォーカスがナビに隠れないことを実際に操作して確認する。
- 現在のナビ項目はaria-currentと塗り潰しアイコン（`activeIcon`）・アクティブピルで示す。装飾だけで選択状態を伝えない。

## カード内の情報整理

- 一覧カード内の状態・温度・産地・精製などのメタデータに`Chip`を多用しない。
- 操作不要な状態（アーカイブ済み・デフォルト等）には[Tag](../../packages/ui/src/components/tag.tsx)、補足属性には`·`区切りの軽量メタデータ行と[Icon](../../packages/ui/src/components/icons.tsx)を使い、カード一覧の視認性と走査性を保つ。

## 日本語の文言

- 操作は「保存する」「削除する」「再試行」のように動詞で書く。
- ラベルで項目を説明し、placeholderだけに頼らない。
- 失敗の文言は、何ができなかったかと次の操作を短く書く。
- 長い店舗名・豆名・URL・メモを折り返す。重要な値を省略する場合は、全文を確認する手段を用意する。
- 同じ操作や状態には同じ言葉を使う。新しい文言は両アプリの利用箇所も確認する。
