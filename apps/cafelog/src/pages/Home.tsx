import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  Icon,
  Loading,
  PageHeading,
  RecentRecord,
  RecentRecords,
  RecentRecordsHeader,
  formatDisplayDate,
} from "@yahatapp/ui";
import { OriginFlag } from "@/components/OriginFlag";
import { useLineMiniApp } from "@/hooks/useLineMiniApp";
import { cafelogQueries } from "@/lib/queries";
import styles from "./content.module.css";

const HomePage = () => {
  const { profile } = useLineMiniApp();
  const logsQuery = useQuery({
    ...cafelogQueries.logs(),
    select: (logs) => logs.slice(0, 4),
  });
  const recentLogs = logsQuery.data ?? [];

  return (
    <div className={styles.page}>
      <PageHeading variant="hero" className={styles.greeting}>
        こんにちは、{profile?.displayName || "ゲスト"}さん
      </PageHeading>
      <Button asChild fullWidth>
        <Link to="/logs/new" viewTransition>
          <Icon name="add" size="sm" />
          新しい一杯を記録する
        </Link>
      </Button>
      <Card>
        <RecentRecordsHeader
          title="最近登録した記録"
          action={
            recentLogs.length > 0 ? (
              <Link to="/logs" viewTransition>
                すべて見る
              </Link>
            ) : undefined
          }
        />
        <CardContent>
          <div className={styles.recentRegion}>
            {logsQuery.isPending ? (
              <Loading label="直近の記録を読み込み中..." className={styles.recentFallback} />
            ) : logsQuery.isError ? (
              <div className={styles.recentFallback}>
                <ErrorState
                  message="記録を取得できませんでした。"
                  onRetry={() => void logsQuery.refetch()}
                />
              </div>
            ) : recentLogs.length === 0 ? (
              <div className={styles.recentFallback}>
                <EmptyState title="まだ記録がありません。" />
              </div>
            ) : (
              <RecentRecords>
                {recentLogs.map((log) => (
                  <RecentRecord key={log.id}>
                    <Link to={`/logs/${log.id}`} data-return-card={log.id} viewTransition>
                      <OriginFlag origin={log.origin} />
                      <span className={styles.recentBody}>
                        <span className={styles.recordTitle}>{log.cafeName}</span>
                        <span className={styles.visit}>
                          {log.origin && (
                            <span>
                              <Icon name="map" size="xs" />
                              {log.origin}
                            </span>
                          )}
                          <time dateTime={log.visitDate ?? log.createdAt}>
                            {!log.visitDate && "登録日 "}
                            {formatDisplayDate(log.visitDate ?? log.createdAt)}
                          </time>
                        </span>
                      </span>
                      {log.rating != null && (
                        <span
                          className={styles.rating}
                          role="img"
                          aria-label={`評価 ${log.rating}`}
                        >
                          <Icon name="star" size="xs" filled className={styles.star} />
                          {log.rating}
                        </span>
                      )}
                    </Link>
                  </RecentRecord>
                ))}
              </RecentRecords>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
export default HomePage;
