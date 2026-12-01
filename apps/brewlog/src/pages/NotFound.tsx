import { Icon, PageHeading } from "@yahatapp/ui";
import styles from "./content.module.css";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/button";
const NotFound = () => {
  return (
    <div className={[styles.stack, styles.center, styles.state].join(" ")}>
      <div className={[styles.tonal, styles.pill, styles.roomy, styles.separated].join(" ")}>
        <Icon name="error" size="xl" className={styles.accent} />
      </div>
      <PageHeading variant="page" className={styles.separated}>
        ページが見つかりません
      </PageHeading>
      <p className={[styles.muted, styles.separated].join(" ")}>
        お探しのページは削除されたか、URLが間違っている可能性があります。
      </p>
      <Button asChild type="button">
        <Link to="/" viewTransition>
          <Icon name="home" size="sm" />
          ホームへ戻る
        </Link>
      </Button>
    </div>
  );
};
export default NotFound;
