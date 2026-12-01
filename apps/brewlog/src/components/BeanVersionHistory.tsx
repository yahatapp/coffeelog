import styles from "./bean-history.module.css";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Icon,
  Spinner,
  formatDisplayDate,
} from "@yahatapp/ui";
import { beanQueries, type Bean } from "@/lib/queries";
import { getBeanGroupId, getBeanVersionLabel, sortBeanVersions } from "@/lib/bean-versions";
export const BeanVersionHistory = ({ bean }: { bean: Bean }) => {
  const beansQuery = useQuery(beanQueries.all());
  const versions = sortBeanVersions(
    (beansQuery.data ?? []).filter((version) => getBeanGroupId(version) === getBeanGroupId(bean)),
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle>バージョン履歴</CardTitle>
      </CardHeader>
      <CardContent>
        <div className={styles.historyBody}>
          {beansQuery.isPending ? (
            <p
              className={[styles.row, styles.body, styles.muted, styles.historyFallback].join(" ")}
              role="status"
            >
              <Spinner size="sm" /> 履歴を読み込み中
            </p>
          ) : beansQuery.isError ? (
            <div
              className={[styles.body, styles.muted, styles.historyFallback].join(" ")}
              role="status"
            >
              <div>
                <p>バージョン履歴を取得できませんでした。</p>
                <Button variant="ghost" onClick={() => void beansQuery.refetch()} type="button">
                  再読み込み
                </Button>
              </div>
            </div>
          ) : versions.length === 0 ? (
            <p className={[styles.body, styles.muted, styles.historyFallback].join(" ")}>
              バージョン履歴はありません。
            </p>
          ) : (
            <ul className={styles.fieldStack}>
              {versions.map((version, index) => (
                <li key={version.id}>
                  <Link
                    to={`/beans/${version.id}`}
                    viewTransition
                    aria-current={version.id === bean.id ? "page" : undefined}
                    className={[
                      styles.tonal,
                      styles.border,
                      styles.rounded,
                      styles.content,
                      styles.row,
                      styles.spread,
                    ].join(" ")}
                  >
                    <div className={[styles.fieldStack, styles.grow].join(" ")}>
                      <p
                        className={[styles.body, styles.strong, styles.accent, styles.wrap].join(
                          " ",
                        )}
                      >
                        {getBeanVersionLabel(version)}
                      </p>
                      <p className={[styles.helper, styles.muted, styles.tabular].join(" ")}>
                        登録日: {formatDisplayDate(version.createdAt)}
                      </p>
                      <p
                        className={[styles.row, styles.wrapping, styles.helper, styles.muted].join(
                          " ",
                        )}
                      >
                        {index === 0 && <span>最新</span>}
                        {version.id === bean.id && <span>表示中</span>}
                        {version.isArchived && <span>アーカイブ済み</span>}
                      </p>
                    </div>
                    <Icon
                      name="chevron_right"
                      size="xs"
                      className={[styles.fixed, styles.muted].join(" ")}
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
