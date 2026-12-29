import {
  Button,
  Icon,
  PageHeading,
  Loading,
  ErrorState,
  RecentRecord,
  RecentRecords,
  RecentRecordsHeader,
  formatDisplayDate,
} from "@yahatapp/ui";
import styles from "./content.module.css";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useLineMiniApp } from "../hooks/useLineMiniApp";
import { logQueries, type BrewLog } from "@/lib/queries";
import { CoffeeBeansIcon } from "../components/ui/CoffeeBeansIcon";
import { Card, CardContent } from "../components/ui/card";
const Home = () => {
  const { profile } = useLineMiniApp();
  const logsQuery = useQuery({
    ...logQueries.all(),
    select: (logs): BrewLog[] => logs.slice(0, 3),
  });
  const recentLogs = logsQuery.data ?? [];
  return (
    <div className={styles.stack}>
      <PageHeading variant="hero">こんにちは、{profile?.displayName || "ゲスト"}さん</PageHeading>
      <Button asChild fullWidth>
        <Link to="/logs/new" viewTransition>
          <Icon name="add" size="sm" />
          抽出を記録する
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
              <Loading className={styles.recentFallback} />
            ) : logsQuery.isError ? (
              <div className={[styles.center, styles.recentFallback].join(" ")}>
                <ErrorState
                  message={<>記録の取得に失敗しました。</>}
                  onRetry={() => void logsQuery.refetch()}
                />
              </div>
            ) : recentLogs.length === 0 ? (
              <div className={[styles.center, styles.recentFallback].join(" ")}>
                <p className={[styles.body, styles.muted, styles.separated].join(" ")}>
                  まだ記録がありません。
                </p>
              </div>
            ) : (
              <RecentRecords>
                {recentLogs.map((log) => {
                  const date = log.brewDate || log.createdAt;
                  const isIced = log.tempType === "ice";
                  return (
                    <RecentRecord key={log.id}>
                      <Link to={`/logs/${log.id}`} data-return-card={log.id} viewTransition>
                        <div className={styles.grow}>
                          <p
                            className={[
                              styles.body,
                              styles.strong,
                              styles.foreground,
                              styles.wrap,
                            ].join(" ")}
                          >
                            {log.bean.name}
                          </p>
                          <p
                            className={[
                              styles.row,
                              styles.wrapping,
                              styles.helper,
                              styles.muted,
                            ].join(" ")}
                          >
                            <time dateTime={date} className={styles.tabular}>
                              {!log.brewDate && "登録日 "}
                              {formatDisplayDate(date)}
                            </time>
                            <span className={isIced ? styles.icedText : styles.hotText}>
                              {isIced ? "アイス" : "ホット"}
                            </span>
                            {log.method && <span>• {log.method}</span>}
                          </p>
                        </div>
                        {log.rating != null && (
                          <div
                            className={[styles.row, styles.muted, styles.fixed].join(" ")}
                            role="img"
                            aria-label={`評価 ${log.rating}`}
                          >
                            <Icon name="star" size="sm" filled className={styles.ratingFilled} />
                            <span
                              className={[styles.helper, styles.strong, styles.tabular].join(" ")}
                            >
                              {log.rating}
                            </span>
                          </div>
                        )}
                      </Link>
                    </RecentRecord>
                  );
                })}
              </RecentRecords>
            )}
          </div>
        </CardContent>
      </Card>

      <section className={styles.tiles}>
        <Link to="/beans" className={styles.entryLink} viewTransition>
          <Card>
            <div className={[styles.content, styles.stack, styles.center].join(" ")}>
              <CoffeeBeansIcon size="lg" className={styles.tileIcon} aria-hidden="true" />
              <span className={[styles.body, styles.strong].join(" ")}>豆を管理</span>
            </div>
          </Card>
        </Link>
        <Link to="/logs" className={styles.entryLink} viewTransition>
          <Card>
            <div className={[styles.content, styles.stack, styles.center].join(" ")}>
              <Icon name="coffee" size="xl" className={styles.tileIcon} />
              <span className={[styles.body, styles.strong].join(" ")}>抽出履歴</span>
            </div>
          </Card>
        </Link>
      </section>
    </div>
  );
};
export default Home;
