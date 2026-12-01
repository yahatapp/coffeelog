import { Icon, formatDisplayDate } from "@yahatapp/ui";
import type { LogsResponse } from "@/lib/queries";
import { OriginFlag } from "./OriginFlag";
import styles from "./cafe-log-list-card.module.css";

type CafeLogListCardProps = { log: LogsResponse[number] };

const DetailItem = ({ label, value }: { label: string; value: string | null }) => (
  <div className={styles.detail}>
    <dt className={styles.muted}>{label}</dt>
    <dd className={styles.value}>{value}</dd>
  </div>
);

export const CafeLogListCard = ({ log }: CafeLogListCardProps) => {
  const coffeeMeta = [
    log.origin ? <span key="origin">{log.origin}</span> : null,
    log.isBlend != null ? <span key="blend">{log.isBlend ? "ブレンド" : "シングル"}</span> : null,
    log.servingStyle ? (
      <span
        key="style"
        className={`${styles.temperature} ${log.servingStyle === "iced" ? styles.iced : styles.hot}`}
      >
        <Icon name={log.servingStyle === "iced" ? "ac_unit" : "local_fire_department"} size="xs" />
        {log.servingStyle === "iced" ? "アイス" : "ホット"}
      </span>
    ) : null,
  ].filter((item) => item !== null);

  return (
    <article className={styles.root}>
      <div className={styles.summary}>
        {log.origin && (
          <div className={styles.origin}>
            <OriginFlag origin={log.origin} />
          </div>
        )}
        <div className={styles.main}>
          <h2 className={styles.title}>{log.cafeName}</h2>
          {coffeeMeta.length > 0 && (
            <div className={styles.meta}>
              {coffeeMeta.map((item, index) => (
                <span key={item.key} className={styles.metaItem}>
                  {index > 0 && <span aria-hidden="true">·</span>}
                  {item}
                </span>
              ))}
            </div>
          )}
          <div className={styles.visit}>
            {log.prefecture && <span>{log.prefecture}</span>}
            <time dateTime={log.visitDate ?? log.createdAt}>
              {!log.visitDate && "登録日 "}
              {formatDisplayDate(log.visitDate ?? log.createdAt)}
            </time>
          </div>
          {log.rating != null && (
            <div className={styles.rating}>
              <Icon name="star" size="sm" filled className={styles.star} />
              <span aria-label={`評価 ${log.rating} / 5`}>{log.rating} / 5</span>
            </div>
          )}
        </div>
      </div>
      {(log.variety || log.process || log.roast) && (
        <dl className={styles.details}>
          {log.variety && <DetailItem label="品種" value={log.variety} />}
          {log.process && <DetailItem label="精製方法" value={log.process} />}
          {log.roast && <DetailItem label="焙煎度" value={log.roast} />}
        </dl>
      )}
    </article>
  );
};
