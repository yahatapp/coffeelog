import styles from "./catalog.module.css";
import "@yahatapp/ui/styles.css";
import "@yahatapp/ui/themes/brewlog.css";
import "@yahatapp/ui/themes/cafelog.css";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Button,
  Input,
  Textarea,
  Select,
  Checkbox,
  Switch,
  Chip,
  ChipButton,
  ChipLink,
  Label,
  Segment,
  Tag,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Icon,
  Loading,
  ErrorState,
  EmptyState,
  NoticeProvider,
  notify,
  Field,
  LogListControls,
  FloatingActionButton,
  StoreLink,
  ConfirmDialog,
  FormNotice,
  ConsentNotice,
  SessionState,
  SettingsProfile,
  SettingsAbout,
  type LogTemperatureFilter,
  type LogSortOrder,
} from "@yahatapp/ui";
function Catalog() {
  const [value, setValue] = useState<"hot" | "iced" | null>("hot");
  const [filter, setFilter] = useState<LogTemperatureFilter>("all");
  const [sort, setSort] = useState<"date" | "rating">("date");
  const [order, setOrder] = useState<LogSortOrder>("desc");
  const [confirmOpen, setConfirmOpen] = useState(false);
  return (
    <main className={styles.root}>
      <h1 className={styles.heading}>UI部品の確認</h1>
      <section className={styles.section} aria-label="基本部品">
        {(
          [
            "primary",
            "primary-container",
            "secondary",
            "outline",
            "outline-variant",
            "ghost",
            "danger",
          ] as const
        ).map((variant) => (
          <Button key={variant} variant={variant}>
            {variant}
          </Button>
        ))}
        <Button asChild loading>
          <a href="#blocked">保存中のリンク</a>
        </Button>
        {(["xs", "sm", "md", "lg", "icon", "icon-lg"] as const).map((size) => (
          <Button key={size} size={size} aria-label={`サイズ ${size}`}>
            {size.startsWith("icon") ? "+" : `サイズ ${size}`}
          </Button>
        ))}
        <Button disabled>利用不可</Button>
        <Button loading>保存中</Button>
      </section>
      <section className={styles.section} aria-label="チップ">
        <Chip>情報ラベル</Chip>
        <Chip tone="tertiary">デフォルト</Chip>
        <Chip tone="hot">ホット</Chip>
        <Chip tone="iced">アイス</Chip>
        <Chip tone="warning">評価 4</Chip>
        <ChipButton>背景ありのチップ</ChipButton>
        <ChipButton variant="outline" textSize="caption">
          枠線のチップ
        </ChipButton>
        <ChipButton variant="outline" disabled>
          利用不可のチップ
        </ChipButton>
        <ChipLink href="#catalog-input">入力欄へのリンク</ChipLink>
      </section>
      <section className={styles.section} aria-label="アイコンとタグ">
        <Icon name="home" size="lg" />
        <Icon name="home" size="lg" filled />
        <Icon name="coffee" size="lg" />
        <Icon name="local_cafe" size="lg" />
        <Tag>標準タグ</Tag>
        <Tag tone="tonal">トナル</Tag>
        <Tag tone="tertiary">デフォルト</Tag>
        <Tag tone="hot">ホット</Tag>
        <Tag tone="iced">アイス</Tag>
        <Tag tone="warning">注意</Tag>
        <Tag tone="error">エラー</Tag>
      </section>
      <section className={styles.section} aria-label="入力部品">
        <Card>
          <CardContent>
            <p>ヘッダーなしの本文</p>
          </CardContent>
        </Card>
        <Card variant="filled">
          <CardContent>
            <p>塗りつぶしカード</p>
          </CardContent>
        </Card>
        <Card variant="elevated">
          <CardContent>
            <p>浮き上がりカード</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>入力と選択</CardTitle>
          </CardHeader>
          <CardContent>
            <Label htmlFor="catalog-input">名前</Label>
            <Input id="catalog-input" placeholder="入力例" />
            <Label htmlFor="catalog-invalid">エラーの入力</Label>
            <Input id="catalog-invalid" aria-invalid="true" aria-describedby="catalog-error" />
            <p id="catalog-error">名前を入力してください。</p>
            <Label htmlFor="catalog-readonly">変更できない値</Label>
            <Input id="catalog-readonly" readOnly value="登録済み" />
            <Label htmlFor="catalog-disabled">利用不可の入力</Label>
            <Input id="catalog-disabled" disabled value="利用不可" />
            <Field label="日付">
              {(control) => <Input {...control} type="date" defaultValue="2026-10-31" />}
            </Field>
            <Field label="補助的な入力" labelVariant="secondary">
              {(control) => <Input {...control} placeholder="まとまりの中の入力" />}
            </Field>
            <Label htmlFor="catalog-select">選択</Label>
            <Select id="catalog-select">
              <option>ホット</option>
              <option>アイス</option>
            </Select>
            <Label htmlFor="catalog-note">メモ</Label>
            <Textarea id="catalog-note" />
            <Field label="利用不可のメモ">
              {(control) => <Textarea {...control} disabled value="利用不可" />}
            </Field>
            <Field label="変更できないメモ">
              {(control) => <Textarea {...control} readOnly value="登録済み" />}
            </Field>
            <Field label="エラーのメモ" error="メモを確認してください。">
              {(control) => <Textarea {...control} />}
            </Field>
            <Field label="利用不可の選択">
              {(control) => (
                <Select {...control} disabled>
                  <option>ホット</option>
                </Select>
              )}
            </Field>
            <Field label="エラーの選択" error="選択してください。">
              {(control) => (
                <Select {...control}>
                  <option>未選択</option>
                </Select>
              )}
            </Field>
            <Label htmlFor="catalog-disabled-check">
              <Checkbox id="catalog-disabled-check" disabled />
              利用不可の確認
            </Label>
            <Label htmlFor="catalog-check">
              <Checkbox id="catalog-check" />
              確認済み
            </Label>
            <div id="catalog-switches" className={styles.section}>
              <Label htmlFor="catalog-switch-off" className={styles.switchSample}>
                <Switch id="catalog-switch-off" />
                オフ
              </Label>
              <Label htmlFor="catalog-switch-on" className={styles.switchSample}>
                <Switch id="catalog-switch-on" defaultChecked />
                オン
              </Label>
              <Label htmlFor="catalog-switch-disabled" className={styles.switchSample}>
                <Switch id="catalog-switch-disabled" disabled />
                無効
              </Label>
            </div>
            <Segment
              ariaLabel="提供温度"
              value={value}
              onValueChange={setValue}
              options={[
                { label: "ホット", value: "hot" },
                { label: "アイス", value: "iced" },
              ]}
            />
            <Segment
              ariaLabel="利用不可の選択肢"
              value="hot"
              onValueChange={() => {}}
              disabled
              options={[
                { label: "ホット", value: "hot" },
                { label: "アイス", value: "iced" },
              ]}
            />
            <Field label="店名" description="正式名称を入力" error="店名が必要です" required>
              {(control) => <Input {...control} />}
            </Field>
          </CardContent>
        </Card>
      </section>
      <section className={styles.section} aria-label="一覧の操作">
        <LogListControls
          filter={filter}
          counts={{ all: 3, hot: 2, iced: 1 }}
          onFilterChange={setFilter}
          sortBy={sort}
          sortOrder={order}
          sortOptions={[
            { value: "date", label: "日付", initialOrder: "desc" },
            { value: "rating", label: "評価", initialOrder: "desc" },
          ]}
          onSortChange={(next) => {
            setOrder(next === sort ? (order === "desc" ? "asc" : "desc") : "desc");
            setSort(next);
          }}
        />
      </section>
      <section className={styles.section} aria-label="画面の状態">
        <Loading />
        <ErrorState onRetry={() => {}} />
        <EmptyState title="記録がありません" description="最初の記録を追加してください。" />
      </section>
      <section className={styles.section} aria-label="店舗リンク">
        <StoreLink href="https://www.instagram.com/example/" />
        <StoreLink href="https://maps.google.com/?q=tokyo" showExternalIndicator />
        <StoreLink href="https://example.com/" appearance="icon" />
      </section>
      <section className={styles.section} aria-label="通知と確認">
        <FormNotice message="入力内容を確認してください。" />
        <Button onClick={() => notify({ variant: "warning", message: "確認用の通知" })}>
          通知する
        </Button>
        <Button variant="danger" onClick={() => setConfirmOpen(true)}>
          確認ダイアログを開く
        </Button>
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title="記録を削除しますか？"
          description="この操作は取り消せません。"
          confirmLabel="削除する"
          confirmVariant="danger"
          onConfirm={() => {
            setConfirmOpen(false);
            notify({ variant: "success", message: "削除しました" });
          }}
        />
      </section>
      <section className={styles.section} aria-label="設定と同意">
        <ConsentNotice
          servicesLabel="Google Analytics"
          onAccept={() => notify({ variant: "success", message: "計測を許可しました" })}
          onDecline={() =>
            notify({ variant: "warning", message: "計測を許可しない設定にしました" })
          }
        />
        <SettingsProfile
          profile={{ displayName: "コーヒー太郎" }}
          fallbackIcon={<Icon name="coffee" size="lg" />}
        />
        <SettingsAbout
          appName="Brewlog"
          logoutIcon={<Icon name="logout" size="md" />}
          onLogout={() => notify({ variant: "warning", message: "ログアウトしました" })}
        />
      </section>
      <section className={styles.section} aria-label="セッション状態">
        <SessionState
          status="error"
          message="セッションの有効期限が切れました。"
          onRelogin={() => notify({ variant: "warning", message: "再ログインを実行しました" })}
        />
      </section>
      <FloatingActionButton
        icon={<Icon name="add" />}
        aria-label="記録を追加"
        offsetForNav={false}
        onClick={() => notify({ variant: "success", message: "FABからの追加操作" })}
      />
    </main>
  );
}
createRoot(document.getElementById("root")!).render(
  <NoticeProvider>
    <Catalog />
  </NoticeProvider>,
);
