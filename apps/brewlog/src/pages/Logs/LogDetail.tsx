import {
  PageHeading,
  PageStatus,
  useAppBack,
  Loading,
  ErrorState,
  EmptyState,
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Icon,
  Tag,
  formatDisplayDate,
} from "@yahatapp/ui";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { logQueries, type BrewLog } from "@/lib/queries";
import { OriginFlag } from "@/components/ui/OriginFlag";
import { PourTimeline } from "@/components/PourTimeline";
import styles from "./log-detail.module.css";

const grindLabel = (clicks: number, grinder: BrewLog["grinder"]) => {
  if (clicks <= (grinder?.fineMax ?? 6)) return "細挽き";
  if (clicks <= (grinder?.mediumFineMax ?? 9)) return "中細挽き";
  if (clicks <= (grinder?.mediumMax ?? 15)) return "中挽き";
  if (clicks <= (grinder?.mediumCoarseMax ?? 22)) return "中粗挽き";
  return "粗挽き";
};
const formatSeconds = (seconds: number) =>
  seconds < 60
    ? `${seconds}秒`
    : `${Math.floor(seconds / 60)}分${seconds % 60 ? `${seconds % 60}秒` : ""}`;

const LogDetail = () => {
  const { id } = useParams<{ id: string }>();
  const goBack = useAppBack("/logs");
  const logQuery = useQuery(logQueries.detail(id ?? ""));
  if (logQuery.isPending)
    return (
      <PageStatus>
        <Loading />
      </PageStatus>
    );
  if (logQuery.isError)
    return (
      <PageStatus>
        <ErrorState
          message="抽出記録の取得に失敗しました。"
          onRetry={() => void logQuery.refetch()}
        />
      </PageStatus>
    );
  const log = logQuery.data;
  if (!log)
    return (
      <PageStatus>
        <EmptyState
          title="記録が見つかりませんでした。"
          action={
            <Button asChild>
              <Link to="/logs" viewTransition>
                履歴に戻る
              </Link>
            </Button>
          }
        />
      </PageStatus>
    );

  const firstPour = log.pours?.find((pour) => pour.pourNumber === 1);
  return (
    <div className={styles.page}>
      <div className={styles.toolbar}>
        <div className={styles.titleRow}>
          <Button variant="ghost" size="icon" aria-label="戻る" onClick={goBack}>
            <Icon name="arrow_back" size="md" />
          </Button>
          <PageHeading variant="page">抽出記録詳細</PageHeading>
        </div>
        <Button asChild size="sm" variant="outline-variant">
          <Link to={`/logs/${log.id}/edit`} viewTransition>
            <Icon name="edit" size="xs" />
            編集
          </Link>
        </Button>
      </div>

      <Card>
        <CardContent>
          <div className={styles.overview}>
            <div className={styles.metadata}>
              <span className={styles.date}>
                {!log.brewDate && "登録日 "}
                {formatDisplayDate(log.brewDate || log.createdAt)}
              </span>
              <div className={styles.badges}>
                <Tag tone={log.tempType === "ice" ? "iced" : "hot"}>
                  {log.tempType === "ice" ? "アイス" : "ホット"}
                </Tag>
                {log.rating != null && (
                  <Tag tone="warning" aria-label={`評価 ${log.rating} / 5`}>
                    <Icon name="star" size="xs" filled />
                    <span className={styles.ratingValue}>{log.rating}</span>
                    <span className={styles.ratingMax}>/ 5</span>
                  </Tag>
                )}
              </div>
            </div>
            <Link
              to={`/beans/${log.bean.id}`}
              viewTransition
              className={styles.beanLink}
              aria-label={`${log.bean.name}の詳細を見る`}
            >
              <div className={styles.beanInfo}>
                <span className={styles.eyebrow}>コーヒー豆</span>
                <h2 className={styles.beanName}>{log.bean.name}</h2>
                {log.bean.origin && (
                  <span className={styles.origin}>
                    <OriginFlag origin={log.bean.origin} size="sm" decorative />
                    {log.bean.origin}
                  </span>
                )}
                <span className={styles.linkLabel}>豆の詳細を見る</span>
              </div>
              <Icon name="chevron_right" size="md" className={styles.chevron} />
            </Link>
            <div className={styles.metrics} role="group" aria-label="抽出条件">
              {[
                {
                  label: "湯温",
                  value: log.waterTemp,
                  unit: "℃",
                  iconName: "thermometer" as const,
                },
                { label: "豆量", value: log.beanAmount, unit: "g", iconName: "scale" as const },
                {
                  label: "注水量",
                  value: log.waterAmount,
                  unit: "ml",
                  iconName: "water_drop" as const,
                },
              ].map(({ label, value, unit, iconName }) => (
                <div className={styles.metric} key={label}>
                  <Icon name={iconName} size="sm" />
                  <span className={styles.metricLabel}>{label}</span>
                  <span className={styles.metricValue}>
                    {value ?? "—"}
                    {value != null && <span className={styles.unit}>{unit}</span>}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle as="h2">抽出レシピ詳細</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className={styles.details}>
            <div className={styles.detailRow}>
              <dt>器具 / 方法</dt>
              <dd>
                {log.dripper?.name || log.method || "未設定"}
                {log.dripper && log.method && (
                  <span className={styles.secondary}>{log.method}</span>
                )}
              </dd>
            </div>
            <div className={styles.detailRow}>
              <dt>グラインダー</dt>
              <dd>{log.grinder?.name || "未設定"}</dd>
            </div>
            <div className={styles.detailRow}>
              <dt>挽き目</dt>
              <dd>
                {log.grindSize != null ? (
                  <>
                    {grindLabel(log.grindSize, log.grinder)}
                    <span className={styles.secondary}>{log.grindSize} clicks</span>
                  </>
                ) : (
                  "未設定"
                )}
              </dd>
            </div>
            {log.tempType === "ice" && (
              <div className={styles.detailRow}>
                <dt>氷の量</dt>
                <dd>{log.iceAmount != null ? `${log.iceAmount} g` : "未設定"}</dd>
              </div>
            )}
            {firstPour?.duration != null && (
              <div className={styles.detailRow}>
                <dt>蒸らし時間</dt>
                <dd>{firstPour?.duration} 秒</dd>
              </div>
            )}
            {log.drawdownTime != null && (
              <div className={styles.detailRow}>
                <dt>落ち切り時間</dt>
                <dd>{formatSeconds(log.drawdownTime)}</dd>
              </div>
            )}
            <div className={styles.detailRow}>
              <dt>リンス</dt>
              <dd>
                {typeof log.hasRinse === "boolean" ? (log.hasRinse ? "あり" : "なし") : "未記録"}
              </dd>
            </div>
            <div className={styles.detailRow}>
              <dt>加水</dt>
              <dd>{log.hasBypass ? "あり" : "なし"}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      {log.pours && log.pours.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle as="h2">注ぎ方レシピ・タイムライン</CardTitle>
          </CardHeader>
          <CardContent>
            <PourTimeline
              pours={log.pours}
              drawdownTime={log.drawdownTime}
              waterAmount={log.waterAmount}
            />
          </CardContent>
        </Card>
      )}

      {[
        { title: "抽出コメント", text: log.brewComment },
        { title: "テイスティングノート", text: log.note },
      ].map(
        ({ title, text }) =>
          text && (
            <Card key={title}>
              <CardHeader>
                <CardTitle as="h2">{title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className={styles.note}>{text}</p>
              </CardContent>
            </Card>
          ),
      )}
      <div className={styles.author}>
        <span className={styles.authorLabel}>
          <Icon name="coffee_maker" size="xs" />
          淹れた人
        </span>
        <span className={styles.authorName}>
          {log.user.avatarUrl && <img src={log.user.avatarUrl} alt="" className={styles.avatar} />}
          {log.user.displayName}
        </span>
      </div>
    </div>
  );
};
export default LogDetail;
