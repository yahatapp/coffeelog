import { Button, PageHeading } from "@yahatapp/ui";
import { Link } from "react-router-dom";
import styles from "./content.module.css";

export default function NotFoundPage() {
  return (
    <div className={styles.notFound}>
      <PageHeading variant="page">ページが見つかりません</PageHeading>
      <p className={styles.muted}>お探しのページは存在しないようです。</p>
      <Button asChild>
        <Link to="/" viewTransition>
          ホームに戻る
        </Link>
      </Button>
    </div>
  );
}
